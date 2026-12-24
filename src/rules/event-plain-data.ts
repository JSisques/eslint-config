import { createRule } from './create-rule.js';
import { importsValueObject } from './type-names.js';

/**
 * DDD-36: an event is stored and can be read by code that does not know the value objects of its
 * context, so its data is plain. A command is the opposite: it stays inside the context (DDD-35).
 */
export const eventPlainData = createRule({
  name: 'event-plain-data',
  meta: {
    type: 'problem',
    docs: { description: 'A domain event has no value objects (DDD-36).' },
    schema: [],
    messages: {
      valueObject: 'DDD-36: the data of an event is plain; the aggregate converts its value objects before recording it.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      ImportDeclaration(node) {
        if (importsValueObject(node)) context.report({ node, messageId: 'valueObject' });
      },
    };
  },
});
