import { createFolderStructure, type FolderStructureConfig } from 'eslint-plugin-project-structure';

import { readContexts } from '../contexts.js';
import type { IResolvedDddOptions } from '../options.js';
import type { FolderRule } from './artifact.js';
import { applicationLayer } from './application.js';
import { domainLayer } from './domain.js';
import { infrastructureLayer } from './infrastructure.js';
import { transportLayer } from './transport.js';

/** Files placed directly in `src/`, `src/contexts/` or a context folder wire the application (DDD-24). */
const COMPOSITION_ROOT_FILE: FolderRule = { name: '{kebab-case}(.{kebab-case})?.(ts|tsx)' };

/** Placeholder for a folder whose content a later rule set defines. */
const anyContent = (name: string): FolderRule => ({ name, children: [] });

function contextFolder(options: IResolvedDddOptions, name: string, targets: string[]): FolderRule {
  return {
    name,
    children: [
      COMPOSITION_ROOT_FILE,
      domainLayer,
      applicationLayer,
      infrastructureLayer(options, targets),
      // `presentation/` content is defined with DDD-27 and DDD-28 (T7.1).
      options.drivingLayer === 'transport' ? transportLayer : anyContent('presentation'),
    ],
  };
}

/**
 * One tree per existing context, so each one knows its valid adapter targets (DDD-21). Without
 * contexts on disk, a generic kebab-case context is accepted.
 */
function contextFolders(options: IResolvedDddOptions): FolderRule[] {
  const contexts = readContexts(options.root);
  if (contexts.length === 0) return [contextFolder(options, '{kebab-case}', [])];
  return contexts.map((context) =>
    contextFolder(
      options,
      context,
      contexts.filter((other) => other !== context),
    ),
  );
}

export function folderStructure(options: IResolvedDddOptions): FolderStructureConfig {
  return createFolderStructure({
    projectRoot: options.root,
    structureRoot: 'src',
    longPathsInfo: false,
    structure: [
      COMPOSITION_ROOT_FILE,
      { name: 'contexts', children: [COMPOSITION_ROOT_FILE, ...contextFolders(options)] },
      anyContent('shared'),
      anyContent('core'),
    ],
  });
}
