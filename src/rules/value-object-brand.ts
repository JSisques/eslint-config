import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { isExported } from './ast.js';
import { createRule } from './create-rule.js';
import { memberName } from './type-names.js';

function isTypeofClass(type: TSESTree.TypeNode | undefined, className: string | undefined): boolean {
  return (
    type?.type === AST_NODE_TYPES.TSTypeQuery &&
    type.exprName.type === AST_NODE_TYPES.Identifier &&
    type.exprName.name === className
  );
}

/**
 * DDD-34: TypeScript compares types by structure, so two value objects with the same members are the
 * same type until each declares a brand. Only a `protected` one keeps siblings apart: a public
 * `typeof` brand still compares by structure.
 */
export const valueObjectBrand = createRule({
  name: 'value-object-brand',
  meta: {
    type: 'problem',
    docs: { description: 'Value objects declare a `brand` of their own type (DDD-34).' },
    schema: [],
    messages: {
      missing: 'DDD-34: add `declare protected readonly brand: typeof {{name}};` to the value object.',
      malformed: 'DDD-34: write the brand as `declare protected readonly brand: typeof {{name}};`.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      ClassDeclaration(node) {
        if (node.abstract || !node.superClass || !isExported(node, context.sourceCode.ast)) return;
        const className = node.id?.name;
        const data = { name: className ?? '{Name}' };
        const brand = node.body.body.find((member) => memberName(member) === 'brand');
        if (!brand) {
          context.report({ node: node.id ?? node, messageId: 'missing', data });
          return;
        }
        const valid =
          brand.type === AST_NODE_TYPES.PropertyDefinition &&
          brand.declare &&
          brand.accessibility === 'protected' &&
          brand.readonly &&
          !brand.static &&
          !brand.value &&
          isTypeofClass(brand.typeAnnotation?.typeAnnotation, className);
        if (!valid) context.report({ node: brand, messageId: 'malformed', data });
      },
    };
  },
});
