import type { ESLint } from 'eslint';

import { builderBuildsAggregate } from './builder-builds-aggregate.js';
import { cqrsHandlerWiring } from './cqrs-handler-wiring.js';
import { noInjectedBuilder } from './no-injected-builder.js';
import { noInlineGraphql } from './no-inline-graphql.js';
import { noParentImports } from './no-parent-imports.js';
import { propsConstructor } from './props-constructor.js';
import { queryHandlerReturnsPaginatedResult } from './query-handler-returns-paginated-result.js';

/** Custom rules of this package, registered under the `jsisques/` prefix. One shared object. */
export const jsisquesPlugin: ESLint.Plugin = {
  meta: { name: '@jsisques/eslint-plugin' },
  rules: {
    'builder-builds-aggregate': builderBuildsAggregate,
    'cqrs-handler-wiring': cqrsHandlerWiring,
    'no-injected-builder': noInjectedBuilder,
    'no-inline-graphql': noInlineGraphql,
    'no-parent-imports': noParentImports,
    'props-constructor': propsConstructor,
    'query-handler-returns-paginated-result': queryHandlerReturnsPaginatedResult,
  } as unknown as ESLint.Plugin['rules'],
};
