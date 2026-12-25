import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';
import { importsValueObject } from './type-names.js';

/** Specifier of an aggregate or view model file (DDD-1), with or without extension. */
const MODEL_MODULE = /\.(aggregate|view-model)(\.[cm]?[jt]s)?$/;

/** `ids` is for a command that affects many aggregates. */
function isId(member: TSESTree.TypeElement): boolean {
  if (member.type !== AST_NODE_TYPES.TSPropertySignature) return false;
  const { key } = member;
  const name = key.type === AST_NODE_TYPES.Identifier ? key.name : key.type === AST_NODE_TYPES.Literal && key.value;
  return name === 'id' || name === 'ids';
}

/**
 * DDD-4: a command says which aggregate it affected, and callers read its state through a query. An
 * interface that extends another one may inherit its `id`, and the rule reads one file.
 */
export const commandResultMinimal = createRule({
  name: 'command-result-minimal',
  meta: {
    type: 'problem',
    docs: { description: 'The result of a command has an id and only plain values (DDD-4).' },
    schema: [],
    messages: {
      id: 'DDD-4: the result of a command has the `id` of the affected aggregate, or `ids` when there are many.',
      plain:
        'DDD-4: the result of a command has plain values, not aggregates, view models or value objects; read the state through a query.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      ImportDeclaration(node) {
        if (MODEL_MODULE.test(node.source.value) || importsValueObject(node)) {
          context.report({ node, messageId: 'plain' });
        }
      },
      TSInterfaceDeclaration(node) {
        if (node.extends.length === 0 && !node.body.body.some(isId)) context.report({ node: node.id, messageId: 'id' });
      },
    };
  },
});
