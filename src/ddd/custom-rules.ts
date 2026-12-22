import type { Linter } from 'eslint';

import { jsisquesPlugin } from '../rules/index.js';
import { type IResolvedDddOptions, layerBases } from './options.js';

/** Kinds whose constructor takes a props object, from the DDD-9 table. */
const PROPS_DOMAIN_KINDS = ['aggregates', 'events', 'exceptions', 'value-objects', 'view-models'];

/** Rules written in this package for decisions no existing rule covers (rules.md, `custom`). */
export function customRules(options: IResolvedDddOptions): Linter.Config[] {
  const bases = layerBases(options);
  const inUseCases = (kind: string, file: string) => bases.map((base) => `${base}/application/${kind}/*/${file}`);
  const propsKindFiles = [
    ...bases.flatMap((base) => PROPS_DOMAIN_KINDS.map((kind) => `${base}/domain/${kind}/**/*.ts`)),
    ...inUseCases('commands', '*.command.ts'),
    ...inUseCases('queries', '*.query.ts'),
  ];

  return [
    {
      name: '@jsisques/ddd/props-constructors',
      files: propsKindFiles,
      // `propsRuleIgnores` (issue #31) exempts deliberate non-props constructors, e.g. base-class kits.
      ignores: ['**/*.spec.ts', ...options.propsRuleIgnores],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/props-constructor': options.severity },
    },
    {
      name: '@jsisques/ddd/builders-injection',
      files: ['src/**/*.{ts,tsx,mts,cts}'],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/no-injected-builder': options.severity },
    },
    {
      name: '@jsisques/ddd/builders',
      files: ['src/**/domain/builders/**/*.builder.ts'],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/builder-builds-aggregate': options.severity },
    },
    {
      name: '@jsisques/ddd/query-handlers',
      files: inUseCases('queries', '*.handler.ts'),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/query-handler-returns-paginated-result': options.severity },
    },
  ];
}
