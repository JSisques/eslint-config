import { AST_NODE_TYPES, ASTUtils, type TSESTree } from '@typescript-eslint/utils';

import { isNameExported, literalValue } from './ast.js';
import { createRule } from './create-rule.js';

function findProperty(object: TSESTree.Node | undefined, name: string) {
  if (object?.type !== AST_NODE_TYPES.ObjectExpression) return undefined;
  return object.properties
    .filter((property) => property.type === AST_NODE_TYPES.Property)
    .find((property) => ASTUtils.getPropertyName(property) === name);
}

/** The constant that receives the call, when the file exports it. */
function exportedConstant({ parent }: TSESTree.CallExpression, program: TSESTree.Program): string | undefined {
  if (parent.type !== AST_NODE_TYPES.VariableDeclarator || parent.id.type !== AST_NODE_TYPES.Identifier) return undefined;
  const { name } = parent.id;
  const isExported =
    parent.parent.parent.type === AST_NODE_TYPES.ExportNamedDeclaration || isNameExported(name, program);
  return isExported ? name : undefined;
}

/** DDD-41: the table comes from the name of the entity, and nothing else finds a typo in that name. */
export const entityNames = createRule({
  name: 'entity-names',
  meta: {
    type: 'problem',
    docs: { description: 'A MikroORM entity has the name of its constant and does not write its table (DDD-41).' },
    fixable: 'code',
    schema: [],
    messages: {
      name: "DDD-41: the `name` of the entity is a literal text, the same as its constant: `'{{expected}}'`.",
      tableName: 'DDD-41: do not write `tableName`: the naming strategy of MikroORM takes the table from the `name` of the entity.',
    },
  },
  defaultOptions: [],
  create(context) {
    const localNames = new Set<string>();
    return {
      ImportDeclaration({ source, specifiers }) {
        if (!source.value.startsWith('@mikro-orm/')) return;
        for (const specifier of specifiers) {
          if (
            specifier.type === AST_NODE_TYPES.ImportSpecifier &&
            specifier.imported.type === AST_NODE_TYPES.Identifier &&
            specifier.imported.name === 'defineEntity'
          ) {
            localNames.add(specifier.local.name);
          }
        }
      },
      CallExpression(node) {
        if (node.callee.type !== AST_NODE_TYPES.Identifier || !localNames.has(node.callee.name)) return;

        // A missing `name` is already an error of the types.
        const name = findProperty(node.arguments[0], 'name');
        const expected = exportedConstant(node, context.sourceCode.ast);
        if (name && expected && literalValue(name.value) !== expected) {
          const quote = context.sourceCode.getText(name.value).startsWith("'") ? "'" : '"';
          context.report({
            node: name,
            messageId: 'name',
            data: { expected },
            // The whole property, because `{ name }` has no value to replace.
            fix: (fixer) => fixer.replaceText(name, `name: ${quote}${expected}${quote}`),
          });
        }

        const tableName = findProperty(node.arguments[0], 'tableName');
        if (tableName) context.report({ node: tableName, messageId: 'tableName' });
      },
    };
  },
});
