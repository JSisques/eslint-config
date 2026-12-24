import { AST_NODE_TYPES, type TSESLint, type TSESTree } from '@typescript-eslint/utils';
import { findVariable } from '@typescript-eslint/utils/ast-utils';

import { createRule } from './create-rule.js';
import { memberName } from './type-names.js';

type ClassNode = TSESTree.ClassDeclaration | TSESTree.ClassExpression;

/**
 * Options of the base classes that are not limits: the list of an `EnumValueObject`, which can be
 * shared (issue #24), and the version of a `UuidValueObject`, which is a format.
 */
const NOT_LIMITS: readonly string[] = ['values', 'version'];

function enclosingClass(node: TSESTree.Node): ClassNode | undefined {
  let current = node.parent;
  while (current) {
    if (current.type === AST_NODE_TYPES.ClassDeclaration || current.type === AST_NODE_TYPES.ClassExpression) {
      return current;
    }
    current = current.parent;
  }
  return undefined;
}

/** Any number but `0` and `1`: "not empty" needs no name. */
function isUnnamedNumber(node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.UnaryExpression) {
    return node.argument.type === AST_NODE_TYPES.Literal && typeof node.argument.value === 'number';
  }
  return (
    node.type === AST_NODE_TYPES.Literal && typeof node.value === 'number' && node.value !== 0 && node.value !== 1
  );
}

/** A constant whose value is written in this file and is a regular expression, a text or a boolean. */
function holdsNoLimit(node: TSESTree.Node): boolean {
  return (
    node.type === AST_NODE_TYPES.VariableDeclarator &&
    node.init?.type === AST_NODE_TYPES.Literal &&
    typeof node.init.value !== 'number'
  );
}

/** An imported constant or one of this file. The parameters of the constructor are data, not limits. */
function isConstant(node: TSESTree.Identifier, scope: TSESLint.Scope.Scope): boolean {
  const definition = findVariable(scope, node)?.defs[0];
  return definition !== undefined && definition.type !== 'Parameter' && !holdsNoLimit(definition.node);
}

function isOwnStaticReadonly(node: TSESTree.MemberExpression, owner: ClassNode): boolean {
  const { object, property } = node;
  return (
    object.type === AST_NODE_TYPES.Identifier &&
    object.name === owner.id?.name &&
    !node.computed &&
    property.type === AST_NODE_TYPES.Identifier &&
    owner.body.body.some(
      (member) =>
        member.type === AST_NODE_TYPES.PropertyDefinition &&
        member.static &&
        member.readonly &&
        memberName(member) === property.name,
    )
  );
}

/**
 * DDD-15: a value object protects its own invariants, so its limits are `static readonly` members of
 * the class, where the ORM entity or a schema can read them instead of writing the number again.
 */
export const valueObjectLimits = createRule({
  name: 'value-object-limits',
  meta: {
    type: 'problem',
    docs: { description: 'The limits of a value object are `static readonly` members of its class (DDD-15).' },
    schema: [],
    messages: {
      foreign: 'DDD-15: a limit belongs to its value object; declare it as static readonly in {{name}}.',
      unnamed: 'DDD-15: name this limit, for example static readonly MAX_LENGTH, so other files can read it.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      'CallExpression[callee.type="Super"]'(node: TSESTree.CallExpression) {
        const options = node.arguments[1];
        const owner = enclosingClass(node);
        if (options?.type !== AST_NODE_TYPES.ObjectExpression || !owner || owner.abstract) return;
        const scope = context.sourceCode.getScope(node);

        for (const option of options.properties) {
          if (option.type !== AST_NODE_TYPES.Property) continue;
          if (option.key.type === AST_NODE_TYPES.Identifier && NOT_LIMITS.includes(option.key.name)) continue;

          const { value } = option;
          if (isUnnamedNumber(value)) {
            context.report({ node: value, messageId: 'unnamed' });
            continue;
          }
          const foreign =
            value.type === AST_NODE_TYPES.MemberExpression
              ? value.object.type === AST_NODE_TYPES.Identifier &&
                isConstant(value.object, scope) &&
                !isOwnStaticReadonly(value, owner)
              : value.type === AST_NODE_TYPES.Identifier && isConstant(value, scope);
          if (foreign) {
            context.report({ node: value, messageId: 'foreign', data: { name: owner.id?.name ?? 'the class' } });
          }
        }
      },
    };
  },
});
