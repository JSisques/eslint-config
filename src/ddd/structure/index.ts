import { createFolderStructure, type FolderStructureConfig } from 'eslint-plugin-project-structure';

import type { IResolvedDddOptions } from '../options.js';
import type { FolderRule } from './artifact.js';
import { applicationLayer } from './application.js';
import { domainLayer } from './domain.js';
import { infrastructureLayer } from './infrastructure.js';

/** Files placed directly in `src/`, `src/contexts/` or a context folder wire the application (DDD-24). */
const COMPOSITION_ROOT_FILE: FolderRule = { name: '{kebab-case}(.{kebab-case})?.(ts|tsx)' };

/** Placeholder for a folder whose content a later rule set defines. */
const anyContent = (name: string): FolderRule => ({ name, children: [] });

function contextFolder(options: IResolvedDddOptions): FolderRule {
  return {
    name: '{kebab-case}',
    children: [
      COMPOSITION_ROOT_FILE,
      domainLayer,
      applicationLayer,
      infrastructureLayer(options),
      anyContent(options.drivingLayer),
    ],
  };
}

export function folderStructure(options: IResolvedDddOptions): FolderStructureConfig {
  return createFolderStructure({
    projectRoot: options.root,
    structureRoot: 'src',
    longPathsInfo: false,
    structure: [
      COMPOSITION_ROOT_FILE,
      { name: 'contexts', children: [COMPOSITION_ROOT_FILE, contextFolder(options)] },
      anyContent('shared'),
      anyContent('core'),
    ],
  });
}
