import type { Linter } from 'eslint';
import astroPlugin from 'eslint-plugin-astro';

import { buildDdd } from '../ddd/index.js';
import type { IDddOptions } from '../ddd/options.js';
import type { ISeverityOptions } from '../types/severity.js';
import { base } from './base.js';

const ASTRO_FILES = ['**/*.astro'];

/** Preset blocks without `files` would also run on `.tsx` islands; keep them on `.astro` files. */
const onAstroFiles = (configs: Linter.Config[], prefix: string): Linter.Config[] =>
  configs.map((config, index) => ({
    ...config,
    name: config.name ?? `${prefix}/${index}`,
    ...(!config.files && config.rules ? { files: ASTRO_FILES } : {}),
  })) as Linter.Config[];

/**
 * Astro entry point (D3, ASTRO-1): base plus `eslint-plugin-astro` `recommended` and
 * `jsx-a11y-recommended` with upstream severities (ASTRO-6), and nothing from React. Its a11y rules
 * live under `astro/jsx-a11y/*`, so composing with `react` never redefines `jsx-a11y`. Our own rules
 * ship with the `severity` option (default `error`).
 */
export const astro = (options: ISeverityOptions = {}): Linter.Config[] => {
  return [
    ...base(options),
    ...onAstroFiles(astroPlugin.configs['recommended'] as Linter.Config[], '@jsisques/astro/recommended'),
    ...onAstroFiles(
      (astroPlugin.configs['jsx-a11y-recommended'] as Linter.Config[]).slice(-1),
      '@jsisques/astro/jsx-a11y-recommended',
    ),
  ];
};

/**
 * `ddd` with drivingLayer `presentation` (ASTRO-2) and `src/pages/` as the routing folder: `.astro`
 * pages only import presentation screens and layouts; `.md` / `.mdx` pages stay allowed (ASTRO-5).
 */
export const ddd = (options: Omit<IDddOptions, 'drivingLayer'> = {}): Linter.Config[] =>
  buildDdd({ ...options, drivingLayer: 'presentation', routes: 'pages' });
