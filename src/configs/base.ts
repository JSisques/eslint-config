import type { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

import { type ISeverityOptions, resolveSeverity } from '../types/severity.js';

export const TYPESCRIPT_FILES = ['**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts'];

/** JS and TS sources, including script blocks that parsers extract as `file.astro/0.ts`. */
export const SCRIPT_FILES = ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'];

/**
 * Base entry point (D3): typescript-eslint `recommended` with upstream severities,
 * plus the TypeScript naming conventions of DDD-13, shipped with the `severity` option (default `error`).
 */
export const base = (options: ISeverityOptions = {}): Linter.Config[] => {
  const severity = resolveSeverity(options);
  return [
    // typescript-eslint sets its parser without `files`. Unscoped, it would override the parser of
    // `.astro` files whenever base appears again after `astro`, as in `[...astro(), ...react()]` (ASTRO-1).
    ...(tseslint.configs.recommended as Linter.Config[]).map((config) => ({
      ...config,
      files: config.files ?? SCRIPT_FILES,
    })),
    {
      name: '@jsisques/base/conventions',
      files: TYPESCRIPT_FILES,
      rules: {
        '@typescript-eslint/naming-convention': [
          severity,
          { selector: 'interface', format: ['PascalCase'], prefix: ['I'] },
        ],
        '@typescript-eslint/consistent-type-definitions': [severity, 'interface'],
      },
    },
  ];
};
