import { createRule } from './create-rule.js';
import { returnTypeOf, typeReferenceName, unwrapPromise } from './type-names.js';

/**
 * DDD-26: `builders/` holds aggregate builders only; view models are built with
 * `new {Name}ViewModel(props)`. Reads the written return type: unannotated methods are not checked.
 */
export const builderBuildsAggregate = createRule({
  name: 'builder-builds-aggregate',
  meta: {
    type: 'problem',
    docs: { description: 'Builders build aggregates, never view models (DDD-26).' },
    schema: [],
    messages: {
      aggregateOnly: 'DDD-26: a builder builds aggregates only; build view models with `new {Name}ViewModel(props)`.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      ClassBody(body) {
        for (const member of body.body) {
          const returnType = unwrapPromise(returnTypeOf(member));
          if (typeReferenceName(returnType)?.endsWith('ViewModel')) {
            context.report({ node: returnType ?? member, messageId: 'aggregateOnly' });
          }
        }
      },
    };
  },
});
