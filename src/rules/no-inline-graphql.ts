import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';

/**
 * DDD-22: every GraphQL operation and shared fragment lives in its own file. The config decides where the rule applies,
 * so any `gql` document it sees is out of place, written as a tagged template or as a call.
 */
export const noInlineGraphql = createRule({
  name: 'no-inline-graphql',
  meta: {
    type: 'problem',
    docs: { description: 'Write GraphQL operations and fragments only in their own files (DDD-22).' },
    schema: [],
    messages: {
      ownFile:
        'DDD-22: write each GraphQL operation or fragment in its own file, under `queries/`, `mutations/` or `fragments/` in `infrastructure/api/graphql/`, and import it.',
    },
  },
  defaultOptions: [],
  create(context) {
    const check = (node: TSESTree.Node, callee: TSESTree.Node): void => {
      if (callee.type === AST_NODE_TYPES.Identifier && callee.name === 'gql') {
        context.report({ node, messageId: 'ownFile' });
      }
    };
    return {
      TaggedTemplateExpression: (node) => check(node, node.tag),
      CallExpression: (node) => check(node, node.callee),
    };
  },
});
