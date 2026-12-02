import type { ESLint } from 'eslint';

import { propsConstructor } from './props-constructor.js';
import { queryHandlerReturnsPaginatedResult } from './query-handler-returns-paginated-result.js';

/** Custom rules of this package, registered under the `jsisques/` prefix. One shared object. */
export const jsisquesPlugin: ESLint.Plugin = {
  meta: { name: '@jsisques/eslint-plugin' },
  rules: {
    'props-constructor': propsConstructor,
    'query-handler-returns-paginated-result': queryHandlerReturnsPaginatedResult,
  } as unknown as ESLint.Plugin['rules'],
};
