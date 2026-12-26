import nextPlugin from '@next/eslint-plugin-next';
import type { Linter } from 'eslint';

import { buildContexts } from '../frontend/index.js';
import type { IContextsOptions } from '../frontend/options.js';
import type { ISeverityOptions } from '../types/severity.js';
import { react } from './react.js';

/**
 * Next.js entry point (D3): `react` (and through it base) plus `@next/eslint-plugin-next`
 * `recommended` and `core-web-vitals` with upstream severities (NEXT-2). Our own rules ship
 * with the `severity` option (default `error`), passed through `react`.
 */
export const nextjs = (options: ISeverityOptions = {}): Linter.Config[] => [
  ...react(options),
  { ...(nextPlugin.configs['recommended'] as Linter.Config), name: '@jsisques/nextjs/recommended' },
  { ...(nextPlugin.configs['core-web-vitals'] as Linter.Config), name: '@jsisques/nextjs/core-web-vitals' },
];

/**
 * The `react` contexts plus `src/app/` as the routing folder: it is allowed in the structure and
 * only imports screens and layouts (NEXT-1).
 */
export const contexts = (options: IContextsOptions = {}): Linter.Config[] =>
  buildContexts({ ...options, routes: 'app' });
