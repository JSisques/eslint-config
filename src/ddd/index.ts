import type { ESLint, Linter } from 'eslint';
import { projectStructurePlugin } from 'eslint-plugin-project-structure';
import tseslint from 'typescript-eslint';

import { type IDddOptions, type IInternalDddOptions, resolveOptions } from './options.js';
import { noClockInDomain } from './contents/clock.js';
import { fileComposition } from './contents/index.js';
import { customRules } from './custom-rules.js';
import { patchFileNames } from './file-names.js';
import { independentModules } from './imports/index.js';
import { patchIndependentModules } from './imports/node-next.js';
import { typeOnlyViewModels } from './imports/type-only.js';
import { folderStructure } from './structure/index.js';

export type { ApiProtocol, DrivingLayer, IDddOptions, Layout } from './options.js';

const SOURCE_FILES = ['src/**/*.ts', 'src/**/*.tsx', 'src/**/*.mts', 'src/**/*.cts'];

/**
 * DDD conventions (docs/ddd.md). Independent of base (D3): compose it with a framework entry point.
 * Reads `src/contexts/*` when the config is built, so context names are data, not hard-coded.
 */
export function ddd(options: IDddOptions): Linter.Config[] {
  return buildDdd(options);
}

/** Framework entry points pass internal options (`routes`) on top of the public ones. */
export function buildDdd(options: IInternalDddOptions): Linter.Config[] {
  const resolved = resolveOptions(options);
  // NodeNext `./a.js` imports of `./a.ts` sources (#23); idempotent.
  patchIndependentModules();
  // Names with digits, such as `plan-3d.builder.ts`; idempotent.
  patchFileNames();

  return [
    {
      name: '@jsisques/ddd/structure',
      files: SOURCE_FILES,
      languageOptions: { parser: tseslint.parser as Linter.Parser },
      plugins: {
        'project-structure': projectStructurePlugin as unknown as ESLint.Plugin,
        // Same plugin object as base, so composing both never redefines the plugin.
        '@typescript-eslint': tseslint.plugin as unknown as ESLint.Plugin,
      },
      // A single driving layer stays a string, so existing readers of the setting keep working.
      settings: {
        jsisques: {
          drivingLayer: resolved.drivingLayers.length === 1 ? resolved.drivingLayers[0] : resolved.drivingLayers,
        },
      },
      rules: {
        'project-structure/folder-structure': [resolved.severity, folderStructure(resolved)],
        'project-structure/independent-modules': [resolved.severity, independentModules(resolved)],
        'project-structure/file-composition': [resolved.severity, fileComposition(resolved)],
      },
    },
    {
      // folder-structure only reads the path, so `.astro` files get it without a parser here:
      // eslint-plugin-astro provides one, and setting ours would override it (ASTRO-3, ASTRO-4).
      name: '@jsisques/ddd/structure-astro',
      files: ['src/**/*.astro'],
      plugins: { 'project-structure': projectStructurePlugin as unknown as ESLint.Plugin },
      rules: {
        'project-structure/folder-structure': [resolved.severity, folderStructure(resolved)],
        // Frontmatter imports of .astro components, screens and pages (DDD-29, DDD-30, ASTRO-5).
        'project-structure/independent-modules': [resolved.severity, independentModules(resolved)],
      },
    },
    ...typeOnlyViewModels(resolved),
    noClockInDomain(resolved),
    ...customRules(resolved),
  ];
}
