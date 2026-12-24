import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';
import { VALUE_OBJECT_MODULE } from './type-names.js';

/**
 * An npm package. Aliases such as `@/`, `~/` or `#/` are not valid package names; any other alias is
 * told apart by the kind suffix of its file (`@contexts/.../note-status.enum`).
 */
const PACKAGE = /^(@[\w.-]+\/)?[\w-][\w.-]*(\/[^.]*(\.[cm]?js)?)?$/;

const ARRAYS = ['Array', 'ReadonlyArray'];

/** Members of a type without `null` and `undefined`, with arrays replaced by their content. */
function fieldTypes(type: TSESTree.TypeNode): TSESTree.TypeNode[] {
  switch (type.type) {
    case AST_NODE_TYPES.TSArrayType:
      return fieldTypes(type.elementType);
    case AST_NODE_TYPES.TSTypeOperator:
      return type.operator === 'readonly' && type.typeAnnotation ? fieldTypes(type.typeAnnotation) : [type];
    case AST_NODE_TYPES.TSTypeReference: {
      const [content] = type.typeArguments?.params ?? [];
      const isArray = type.typeName.type === AST_NODE_TYPES.Identifier && ARRAYS.includes(type.typeName.name);
      return isArray && content ? fieldTypes(content) : [type];
    }
    case AST_NODE_TYPES.TSUnionType:
      return type.types
        .filter(({ type: kind }) => kind !== AST_NODE_TYPES.TSNullKeyword && kind !== AST_NODE_TYPES.TSUndefinedKeyword)
        .flatMap(fieldTypes);
    default:
      return [type];
  }
}

/** Name that the import binds: `Foo` in `Foo`, `ns` in `ns.Foo`. */
function boundName(type: TSESTree.TypeNode): string | undefined {
  if (type.type !== AST_NODE_TYPES.TSTypeReference) return undefined;
  let name = type.typeName;
  while (name.type === AST_NODE_TYPES.TSQualifiedName) name = name.left;
  return name.type === AST_NODE_TYPES.Identifier ? name.name : undefined;
}

/**
 * DDD-35: the constructor of a command converts the plain values of its input, so its fields are value
 * objects. Without type information, a value object is a type imported from a `.vo` module or from a
 * package, whose shared kernel can export any name.
 */
export const commandValueObjects = createRule({
  name: 'command-value-objects',
  meta: {
    type: 'problem',
    docs: { description: 'The fields of a command are value objects (DDD-35).' },
    schema: [],
    messages: {
      plain:
        'DDD-35: the field "{{name}}" of a command must be a value object; convert it in the constructor from the plain value of the input.',
    },
  },
  defaultOptions: [],
  create(context) {
    const imported = new Set(
      context.sourceCode.ast.body.flatMap((node) =>
        node.type === AST_NODE_TYPES.ImportDeclaration &&
        (VALUE_OBJECT_MODULE.test(node.source.value) || PACKAGE.test(node.source.value))
          ? node.specifiers.map(({ local }) => local.name)
          : [],
      ),
    );
    const check = (field: TSESTree.Node, name: string, annotation: TSESTree.TSTypeAnnotation | undefined): void => {
      const valid = annotation && fieldTypes(annotation.typeAnnotation).every((type) => imported.has(boundName(type) ?? ''));
      if (!valid) {
        context.report({ node: field, messageId: 'plain', data: { name } });
      }
    };

    return {
      PropertyDefinition: (node) => check(node, context.sourceCode.getText(node.key), node.typeAnnotation),
      /** `constructor(readonly input: IInput)` declares a field too. */
      TSParameterProperty({ parameter }) {
        const target = parameter.type === AST_NODE_TYPES.AssignmentPattern ? parameter.left : parameter;
        if (target.type === AST_NODE_TYPES.Identifier) check(target, target.name, target.typeAnnotation);
      },
    };
  },
});
