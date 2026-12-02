import type { Linter } from 'eslint';

import { jsisquesPlugin } from '../rules/index.js';

const inUseCases = (kind: string, file: string) => [
  `src/contexts/*/application/${kind}/*/${file}`,
  `src/shared/application/${kind}/*/${file}`,
];

/** Rules written in this package for decisions no existing rule covers (rules.md, `custom`). */
export function customRules(): Linter.Config[] {
  return [
    {
      name: '@jsisques/ddd/query-handlers',
      files: inUseCases('queries', '*.handler.ts'),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/query-handler-returns-paginated-result': 'warn' },
    },
  ];
}
