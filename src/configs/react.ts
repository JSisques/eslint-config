import { fixupConfigRules } from '@eslint/compat';
import type { ESLint, Linter } from 'eslint';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactPlugin from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

import { ddd as coreDdd } from '../ddd/index.js';
import type { IDddOptions } from '../ddd/options.js';
import { type ISeverityOptions, resolveSeverity } from '../types/severity.js';
import { base } from './base.js';

/** JSX files only, so composing with `astro` never applies React rules to `.astro` (ASTRO-1). */
export const JSX_FILES = ['**/*.jsx', '**/*.tsx'];
const HOOK_FILES = ['**/*.{js,jsx,ts,tsx,mts,cts}'];

const scoped = (config: Linter.Config, name: string, files: string[]): Linter.Config => ({ ...config, name, files });

/**
 * React entry point (D3): base plus the third-party presets of REACT-6 with upstream severities.
 * The presentation structure lives in `ddd` (DDD-27 to DDD-30); compose it with `ddd()`.
 * Our own rules ship with the `severity` option (default `error`), except `rules-of-hooks`,
 * which is always `error`.
 */
/**
 * eslint-plugin-react 7.x and eslint-plugin-jsx-a11y 6.x still call context methods removed in
 * ESLint 10 (`context.getFilename()`); `fixupConfigRules` restores them. Same patched objects are
 * exported for `astro`, so composing both never redefines a plugin (ASTRO-1).
 */
const fixedUp = fixupConfigRules([
  scoped(reactPlugin.configs.flat['recommended'] as Linter.Config, '@jsisques/react/recommended', JSX_FILES),
  scoped(reactPlugin.configs.flat['jsx-runtime'] as Linter.Config, '@jsisques/react/jsx-runtime', JSX_FILES),
  scoped(jsxA11y.flatConfigs.recommended, '@jsisques/react/jsx-a11y', JSX_FILES),
] as never) as unknown as Linter.Config[];

const reactRecommended: Linter.Config = fixedUp[0] as Linter.Config;
const reactJsxRuntime: Linter.Config = fixedUp[1] as Linter.Config;
export const jsxA11yRecommended: Linter.Config = fixedUp[2] as Linter.Config;

export const react = (options: ISeverityOptions = {}): Linter.Config[] => {
  const severity = resolveSeverity(options);
  return [
    ...base(options),
    reactRecommended,
    reactJsxRuntime,
    {
      name: '@jsisques/react/settings',
      files: JSX_FILES,
      settings: { react: { version: 'detect' } },
    },
    {
      // Only the two classic hook rules (REACT-6), not the React Compiler rules of the newer presets.
      name: '@jsisques/react/hooks',
      files: HOOK_FILES,
      plugins: { 'react-hooks': reactHooks as unknown as ESLint.Plugin },
      rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': severity },
    },
    jsxA11yRecommended,
  ];
};

/** `ddd` preconfigured for frontends: the driving layer is `presentation` (DDD-22). */
export const ddd = (options: Omit<IDddOptions, 'drivingLayer'> = {}): Linter.Config[] =>
  coreDdd({ ...options, drivingLayer: 'presentation' });
