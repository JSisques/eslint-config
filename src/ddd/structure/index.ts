import { createFolderStructure, type FolderStructureConfig } from 'eslint-plugin-project-structure';

import type { IResolvedDddOptions } from '../options.js';

type FolderRule = NonNullable<FolderStructureConfig['rules']>[string];

/** Files placed directly in `src/`, `src/contexts/` or a context folder wire the application (DDD-24). */
const COMPOSITION_ROOT_FILE: FolderRule = { name: '{kebab-case}(.{kebab-case})?.(ts|tsx)' };

/** Placeholder for a folder whose content a later rule set defines. */
const anyContent = (name: string): FolderRule => ({ name, children: [] });

function contextFolder(options: IResolvedDddOptions): FolderRule {
  return {
    name: '{kebab-case}',
    children: [
      COMPOSITION_ROOT_FILE,
      anyContent('domain'),
      anyContent('application'),
      anyContent('infrastructure'),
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
