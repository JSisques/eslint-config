import { createRule } from './create-rule.js';
import { memberName, returnTypeOf, typeReferenceName, unwrapPromise } from './type-names.js';

/**
 * DDD-5: every query handler returns `PaginatedResult<ViewModel>`. Without type information the rule
 * reads the written annotation, so `execute` must declare it (S6). The type is matched by name, not
 * by import source: any type named `PaginatedResult` passes (accepted trade-off in DDD-5).
 */
export const queryHandlerReturnsPaginatedResult = createRule({
  name: 'query-handler-returns-paginated-result',
  meta: {
    type: 'problem',
    docs: { description: 'Query handlers declare `execute` as returning `PaginatedResult<...>` (DDD-5).' },
    schema: [],
    messages: {
      missingAnnotation:
        'DDD-5: annotate `execute` with `Promise<PaginatedResult<...>>`; the rule reads the written return type.',
      notPaginated:
        'DDD-5: a query handler returns `PaginatedResult<...>`, never a bare view model or an array. An empty result is not an error.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      ClassBody(body) {
        for (const member of body.body) {
          if (memberName(member) !== 'execute') continue;
          const returnType = returnTypeOf(member);
          if (!returnType) {
            context.report({ node: member, messageId: 'missingAnnotation' });
          } else if (typeReferenceName(unwrapPromise(returnType)) !== 'PaginatedResult') {
            context.report({ node: returnType, messageId: 'notPaginated' });
          }
        }
      },
    };
  },
});
