import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { unwrap } from './ast.js';
import { createRule } from './create-rule.js';
import { returnTypeOf, typeReferenceName, unwrapPromise } from './type-names.js';

/** The function is a method, or a function in a class property, whose return type ends in `ResponseDto`. */
function buildsResponse(node: TSESTree.Node | undefined): boolean {
  const member = node?.parent;
  if (member?.type !== AST_NODE_TYPES.MethodDefinition && member?.type !== AST_NODE_TYPES.PropertyDefinition) return false;
  return typeReferenceName(unwrapPromise(returnTypeOf(member)))?.endsWith('ResponseDto') ?? false;
}

function enclosingFunction(node: TSESTree.Node): TSESTree.Node | undefined {
  let current = node.parent;
  while (
    current &&
    current.type !== AST_NODE_TYPES.FunctionExpression &&
    current.type !== AST_NODE_TYPES.ArrowFunctionExpression &&
    current.type !== AST_NODE_TYPES.FunctionDeclaration
  ) {
    current = current.parent;
  }
  return current;
}

/** Spreads of an object literal and of the literals nested in it. `[...tags]` copies a list, not fields. */
function objectSpreads(value: TSESTree.Node | null): TSESTree.SpreadElement[] {
  const node = unwrap(value);
  if (node?.type === AST_NODE_TYPES.ArrayExpression) return node.elements.flatMap(objectSpreads);
  if (node?.type !== AST_NODE_TYPES.ObjectExpression) return [];
  return node.properties.flatMap((member) =>
    member.type === AST_NODE_TYPES.SpreadElement ? [member] : objectSpreads(member.value),
  );
}

/**
 * DDD-20: TypeScript only reports extra fields in an object literal, so returning a variable or a
 * spread leaks every field of the view model without an error.
 */
export const mapperWritesEachField = createRule({
  name: 'mapper-writes-each-field',
  meta: {
    type: 'problem',
    docs: { description: 'A transport mapper writes each field of the response DTO it returns (DDD-20).' },
    schema: [],
    messages: {
      notLiteral:
        'DDD-20: return an object literal with each field of the response DTO; another value can carry fields that the DTO does not declare.',
      spread: 'DDD-20: write each field of the response DTO; a spread also copies the fields that the DTO does not declare.',
    },
  },
  defaultOptions: [],
  create(context) {
    const check = (returned: TSESTree.Node): void => {
      const node = unwrap(returned);
      if (node?.type === AST_NODE_TYPES.ConditionalExpression) {
        check(node.consequent);
        check(node.alternate);
      } else if (node?.type === AST_NODE_TYPES.ObjectExpression) {
        for (const spread of objectSpreads(node)) context.report({ node: spread, messageId: 'spread' });
      } else {
        context.report({ node: returned, messageId: 'notLiteral' });
      }
    };
    return {
      ReturnStatement(node) {
        if (node.argument && buildsResponse(enclosingFunction(node))) check(node.argument);
      },
      ArrowFunctionExpression(node) {
        if (node.body.type !== AST_NODE_TYPES.BlockStatement && buildsResponse(node)) check(node.body);
      },
    };
  },
});
