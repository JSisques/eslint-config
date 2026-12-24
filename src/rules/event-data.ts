import { createRule } from './create-rule.js';

/**
 * DDD-36: a log, an audit or an event store reads the data of any event without knowing which one it
 * is, so it is always in the same property.
 */
export const eventData = createRule({
  name: 'event-data',
  meta: {
    type: 'problem',
    docs: { description: 'The only instance property of a domain event is `data` (DDD-36).' },
    schema: [],
    messages: {
      name: 'DDD-36: the only instance property of an event is `data`; move "{{name}}" into it.',
      declaration: 'DDD-36: declare the data of an event as `readonly data: {type}`.',
      parameter: 'DDD-36: the constructor of an event takes `props`; declare `readonly data: {type}` in the class.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      PropertyDefinition(node) {
        if (node.static) return;
        const name = context.sourceCode.getText(node.key);
        if (name !== 'data') {
          context.report({ node, messageId: 'name', data: { name } });
        } else if (!node.readonly || !node.typeAnnotation) {
          context.report({ node, messageId: 'declaration' });
        }
      },
      TSParameterProperty: (node) => context.report({ node, messageId: 'parameter' }),
    };
  },
});
