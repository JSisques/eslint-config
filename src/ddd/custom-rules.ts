import type { Linter } from 'eslint';

import { jsisquesPlugin } from '../rules/index.js';

const inUseCases = (kind: string, file: string) => [
  `src/contexts/*/application/${kind}/*/${file}`,
  `src/shared/application/${kind}/*/${file}`,
];

/** Kinds whose constructor takes a props object, from the DDD-9 table. */
const PROPS_DOMAIN_KINDS = ['aggregates', 'events', 'exceptions', 'value-objects', 'view-models'];

const propsKindFiles = [
  ...['src/contexts/*', 'src/shared'].flatMap((base) =>
    PROPS_DOMAIN_KINDS.map((kind) => `${base}/domain/${kind}/**/*.ts`),
  ),
  ...inUseCases('commands', '*.command.ts'),
  ...inUseCases('queries', '*.query.ts'),
];

/** Rules written in this package for decisions no existing rule covers (rules.md, `custom`). */
export function customRules(): Linter.Config[] {
  return [
    {
      name: '@jsisques/ddd/props-constructors',
      files: propsKindFiles,
      ignores: ['**/*.spec.ts'],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/props-constructor': 'warn' },
    },
    {
      name: '@jsisques/ddd/builders-injection',
      files: ['src/**/*.{ts,tsx,mts,cts}'],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/no-injected-builder': 'warn' },
    },
    {
      name: '@jsisques/ddd/builders',
      files: ['src/**/domain/builders/**/*.builder.ts'],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/builder-builds-aggregate': 'warn' },
    },
    {
      name: '@jsisques/ddd/query-handlers',
      files: inUseCases('queries', '*.handler.ts'),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/query-handler-returns-paginated-result': 'warn' },
    },
  ];
}
