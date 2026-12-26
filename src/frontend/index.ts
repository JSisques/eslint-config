import type { Linter } from 'eslint';

import { structureBlocks } from '../ddd/blocks.js';
import { noInlineGraphql, noParentImports } from '../ddd/custom-rules.js';
import { resolveSeverity } from '../types/severity.js';
import { fileComposition } from './contents.js';
import { independentModules } from './imports.js';
import { DOCUMENT_FOLDERS } from './kinds.js';
import type { IInternalContextsOptions } from './options.js';
import { folderStructure } from './structure.js';

export type { IContextsOptions } from './options.js';

/**
 * Frontend conventions (docs/contexts.md): contexts without the layers of DDD. Independent of base
 * (D3): compose it with a framework entry point, which passes `routes`.
 */
export function buildContexts(options: IInternalContextsOptions): Linter.Config[] {
  const severity = resolveSeverity(options);
  const resolved = { ...options, root: options.root ?? process.cwd() };
  return [
    ...structureBlocks('@jsisques/contexts', severity, () => ({
      folderStructure: folderStructure(resolved),
      independentModules: independentModules(resolved),
      fileComposition: fileComposition(resolved.root),
    })),
    noInlineGraphql(
      '@jsisques/contexts/inline-graphql',
      severity,
      ['src/contexts/*', 'src/shared'].map((base) => `${base}/${DOCUMENT_FOLDERS}/**`),
    ),
    noParentImports('@jsisques/contexts/parent-imports', severity),
  ];
}
