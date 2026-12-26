import { createFileComposition, type FileCompositionConfig } from 'eslint-plugin-project-structure';

import { documentFile, presentationFile } from '../ddd/contents/index.js';
import { DOCUMENTS, KINDS } from './kinds.js';

const BASES = ['src/contexts/*', 'src/shared'];

const files = (path: string) => BASES.map((base) => `${base}/${path}`);

/**
 * Names of the exports (CTX-5, CTX-6). The main files of `api/` export anything, and there is no
 * rule for exported constants: a frontend has no `constants/` folder, so DDD-15 does not apply.
 */
export function fileComposition(root: string): FileCompositionConfig {
  return createFileComposition({
    projectRoot: root,
    filesRules: [
      ...KINDS.map(({ folder, suffix, formats, exportName }) =>
        // The first format is the one that is linted here: `.astro` files have no TypeScript parser.
        presentationFile(files(`${folder}/*/*.${suffix}.${formats[0]?.extension}`), suffix, exportName),
      ),
      ...DOCUMENTS.map(({ folder, suffix, constant }) =>
        documentFile(files(`api/graphql/${folder}/*/*.${suffix}.ts`), suffix, constant),
      ),
    ],
  });
}
