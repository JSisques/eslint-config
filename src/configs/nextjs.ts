import nextPlugin from '@next/eslint-plugin-next';
import type { Linter } from 'eslint';

import { buildDdd } from '../ddd/index.js';
import type { IDddOptions } from '../ddd/options.js';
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
 * The `react` ddd (drivingLayer `presentation`) plus `src/app/` as the routing folder: it is allowed
 * in the structure and only imports presentation screens and layouts (NEXT-1).
 */
export const ddd = (options: Omit<IDddOptions, 'drivingLayer'> = {}): Linter.Config[] =>
  buildDdd({ ...options, drivingLayer: 'presentation', routes: 'app' });
