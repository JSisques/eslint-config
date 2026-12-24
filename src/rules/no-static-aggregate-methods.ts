import { AST_NODE_TYPES } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';

/**
 * DDD-33: a static factory in an aggregate is a second way to build it, next to its builder. Static
 * properties that hold data are allowed. Applied only to aggregate files by config.
 */
export const noStaticAggregateMethods = createRule({
  name: 'no-static-aggregate-methods',
  meta: {
    type: 'problem',
    docs: { description: 'Aggregates have no static methods (DDD-33).' },
    schema: [],
    messages: {
      noStatic:
        'DDD-33: an aggregate has no static methods; build it with its builder, and record events from an instance method such as `create()`.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      MethodDefinition(node) {
        if (node.static) context.report({ node, messageId: 'noStatic' });
      },
      PropertyDefinition(node) {
        if (
          node.static &&
          (node.value?.type === AST_NODE_TYPES.ArrowFunctionExpression ||
            node.value?.type === AST_NODE_TYPES.FunctionExpression)
        ) {
          context.report({ node, messageId: 'noStatic' });
        }
      },
    };
  },
});
