import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';
import { firstTypeArgument, typeReferenceName } from './type-names.js';

const REJECTED_TYPES: readonly AST_NODE_TYPES[] = [
  AST_NODE_TYPES.TSAnyKeyword,
  AST_NODE_TYPES.TSUnknownKeyword,
  AST_NODE_TYPES.TSTypeLiteral,
];

/**
 * Members of an interface declared in this file. Undefined when they cannot be counted by reading
 * the file: the interface is imported or extends another one.
 */
function memberCount(name: string | undefined, program: TSESTree.Program): number | undefined {
  const declarations = program.body
    .map((statement) => (statement.type === AST_NODE_TYPES.ExportNamedDeclaration ? statement.declaration : statement))
    .filter((node) => node?.type === AST_NODE_TYPES.TSInterfaceDeclaration)
    .filter((node) => node.id.name === name);
  if (declarations.length === 0 || declarations.some((node) => node.extends.length > 0)) return undefined;
  return declarations.flatMap((node) => node.body.body).length;
}

/**
 * DDD-8 for value objects: exactly one parameter, the value itself when the object holds a single
 * one, or an object typed by an interface when it holds several.
 */
export const valueObjectConstructor = createRule({
  name: 'value-object-constructor',
  meta: {
    type: 'suggestion',
    docs: { description: 'Value object constructors take their value, or a props object of several values (DDD-8).' },
    schema: [],
    messages: {
      singleParameter:
        'DDD-8: a value object takes exactly one parameter: its value, or a props object when it holds several.',
      typedParameter:
        'DDD-8: write the parameter as `value: string` or `props: IDimensionsProps`: a plain parameter with a type other than `any`, `unknown` or an inline object.',
      singleValue:
        'DDD-8: a value object of a single value takes it directly (`constructor(value: string)`), without a props interface.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      MethodDefinition(node) {
        if (node.kind !== 'constructor') return;
        const [param, ...rest] = node.value.params;
        if (!param || rest.length > 0) {
          context.report({ node: node.key, messageId: 'singleParameter' });
          return;
        }
        const type = param.type === AST_NODE_TYPES.Identifier ? param.typeAnnotation?.typeAnnotation : undefined;
        if (!type || REJECTED_TYPES.includes(type.type)) {
          context.report({ node: param, messageId: 'typedParameter' });
          return;
        }
        const props = typeReferenceName(type) === 'Readonly' ? firstTypeArgument(type) : type;
        if (memberCount(typeReferenceName(props), context.sourceCode.ast) === 1) {
          context.report({ node: param, messageId: 'singleValue' });
        }
      },
    };
  },
});
