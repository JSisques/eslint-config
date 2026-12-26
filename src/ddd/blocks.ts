import type { ESLint, Linter } from 'eslint';
import {
  type FileCompositionConfig,
  type FolderStructureConfig,
  type IndependentModulesConfig,
  projectStructurePlugin,
} from 'eslint-plugin-project-structure';
import tseslint from 'typescript-eslint';

import type { Severity } from '../types/severity.js';
import { patchFileNames } from './file-names.js';
import { patchIndependentModules } from './imports/node-next.js';

const SOURCE_FILES = ['src/**/*.ts', 'src/**/*.tsx', 'src/**/*.mts', 'src/**/*.cts'];

interface IStructureConfigs {
  folderStructure: FolderStructureConfig;
  independentModules: IndependentModulesConfig;
  fileComposition: FileCompositionConfig;
}

/**
 * The two blocks that run `project-structure`, for `ddd()` and `contexts()`. The plugin is patched
 * before `configs` builds anything for it.
 */
export function structureBlocks(
  prefix: string,
  severity: Severity,
  configs: () => IStructureConfigs,
  settings?: Linter.Config['settings'],
): Linter.Config[] {
  // NodeNext `./a.js` imports of `./a.ts` sources (#23); idempotent.
  patchIndependentModules();
  // Names with digits, such as `plan-3d.builder.ts`; idempotent.
  patchFileNames();
  const { folderStructure, independentModules, fileComposition } = configs();

  return [
    {
      name: `${prefix}/structure`,
      files: SOURCE_FILES,
      languageOptions: { parser: tseslint.parser as Linter.Parser },
      plugins: {
        'project-structure': projectStructurePlugin as unknown as ESLint.Plugin,
        // Same plugin object as base, so composing both never redefines the plugin.
        '@typescript-eslint': tseslint.plugin as unknown as ESLint.Plugin,
      },
      ...(settings ? { settings } : {}),
      rules: {
        'project-structure/folder-structure': [severity, folderStructure],
        'project-structure/independent-modules': [severity, independentModules],
        'project-structure/file-composition': [severity, fileComposition],
      },
    },
    {
      // folder-structure only reads the path, so `.astro` files get it without a parser here:
      // eslint-plugin-astro provides one, and setting ours would override it (ASTRO-3, ASTRO-4).
      name: `${prefix}/structure-astro`,
      files: ['src/**/*.astro'],
      plugins: { 'project-structure': projectStructurePlugin as unknown as ESLint.Plugin },
      rules: {
        'project-structure/folder-structure': [severity, folderStructure],
        // Frontmatter imports of .astro components, screens and pages (CTX-3, ASTRO-5).
        'project-structure/independent-modules': [severity, independentModules],
      },
    },
  ];
}
