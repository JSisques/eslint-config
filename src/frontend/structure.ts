import { createFolderStructure, type FolderStructureConfig } from 'eslint-plugin-project-structure';

import { artifactFolder, type FolderRule } from '../ddd/structure/artifact.js';
import { anyContent, COMPOSITION_ROOT_FILE } from '../ddd/structure/index.js';
import { DOCUMENTS, type IKind, KINDS, TECHNOLOGIES } from './kinds.js';
import type { IInternalContextsOptions } from './options.js';

/**
 * Siblings depend on the main file's extension, so each main file requires its own. With one format
 * the folder also requires it, so a spec never stays without its main file.
 */
function kindFolderRule({ folder, artifactName, suffix, formats }: IKind): FolderRule {
  const main = (extension: string) => `${suffix}.${extension}`;
  const mainFiles = formats.map(({ extension, siblings }) => ({
    name: `{folder-name}.${main(extension)}`,
    enforceExistence: siblings.map((sibling) => `{node-name}.${sibling}`),
  }));
  const siblings = [...new Set(formats.flatMap((format) => format.siblings))].map((sibling) => ({
    name: `{folder-name}.${suffix}.${sibling}`,
  }));
  const only = formats.length === 1 ? formats[0] : undefined;
  return {
    name: folder,
    children: [
      {
        name: artifactName,
        ...(only ? { enforceExistence: [`{node-name}.${main(only.extension)}`] } : {}),
        children: [...mainFiles, ...siblings],
      },
    ],
  };
}

/** One folder per technology; `graphql` also has its documents, without specs (CTX-6). */
const apiFolder: FolderRule = {
  name: 'api',
  children: TECHNOLOGIES.map((technology) => ({
    name: technology,
    children: [
      // First: the document folders are reserved, and `{kebab-case}` also matches them.
      ...(technology === 'graphql'
        ? DOCUMENTS.map(({ folder, artifactName, suffix }) => ({
            name: folder,
            children: [artifactFolder({ suffix, spec: false }, artifactName)],
          }))
        : []),
      artifactFolder({ suffix: technology, spec: true }),
    ],
  })),
};

/** The closed list of folders of a context and of `src/shared/` (CTX-2). */
const FOLDERS: FolderRule[] = [
  apiFolder,
  ...KINDS.map(kindFolderRule),
  // One file for each language. ESLint does not lint `.json`, so this only rejects other files.
  { name: 'i18n', children: [{ name: '*.json' }] },
];

export function folderStructure(options: IInternalContextsOptions & { root: string }): FolderStructureConfig {
  return createFolderStructure({
    projectRoot: options.root,
    structureRoot: 'src',
    longPathsInfo: false,
    structure: [
      // Files directly in `src/` wire the application.
      COMPOSITION_ROOT_FILE,
      { name: 'contexts', children: [{ name: '{kebab-case}', children: FOLDERS }] },
      { name: 'shared', children: FOLDERS },
      anyContent('core'),
      // The framework's routing folder; its layout follows the framework (NEXT-1, ASTRO-5).
      ...(options.routes ? [anyContent(options.routes)] : []),
    ],
  });
}
