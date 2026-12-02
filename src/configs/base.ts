import type { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

export const TYPESCRIPT_FILES = ['**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts'];

/**
 * Base entry point (D3): typescript-eslint `recommended` with upstream severities,
 * plus the TypeScript naming conventions of DDD-13 (own rules ship as `warn`, D4).
 */
export const base: Linter.Config[] = [
  ...(tseslint.configs.recommended as Linter.Config[]),
  {
    name: '@jsisques/base/conventions',
    files: TYPESCRIPT_FILES,
    rules: {
      '@typescript-eslint/naming-convention': [
        'warn',
        { selector: 'interface', format: ['PascalCase'], prefix: ['I'] },
      ],
      '@typescript-eslint/consistent-type-definitions': ['warn', 'interface'],
    },
  },
];
