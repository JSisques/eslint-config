import { createRule } from './create-rule.js';

/**
 * DDD-26: a builder starts empty and its factory calls `new {Name}Builder()`; what it needs arrives
 * through its `with*()` methods. Applied only to builder files by config.
 */
export const builderConstructor = createRule({
  name: 'builder-constructor',
  meta: {
    type: 'problem',
    docs: { description: 'A builder has no constructor parameters (DDD-26).' },
    schema: [],
    messages: {
      noParameters: 'DDD-26: a builder has no constructor parameters; pass its values with `with*()` methods.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      MethodDefinition(node) {
        if (node.kind !== 'constructor') return;
        for (const param of node.value.params) context.report({ node: param, messageId: 'noParameters' });
      },
    };
  },
});
