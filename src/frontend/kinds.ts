import { API_PROTOCOLS } from '../ddd/options.js';

/**
 * The folders of a context and of `src/shared/` (CTX-2). Structure, imports and contents all read
 * these tables, so each fact is written once. `i18n/` holds no artifacts, so it has no row.
 */

interface IFileFormat {
  /** Main file extension. */
  extension: string;
  /** Files required next to the main file, as `{main}.{sibling}` (CTX-4). */
  siblings: string[];
}

/** `.tsx` artifacts need a spec and a story (REACT-2); `.astro` ones a Container API spec (ASTRO-4). */
const TSX_VISUAL: IFileFormat = { extension: 'tsx', siblings: ['spec.tsx', 'stories.tsx'] };
const ASTRO_VISUAL: IFileFormat = { extension: 'astro', siblings: ['spec.ts'] };
/** Providers render nothing of their own, so they have no story. */
const TSX: IFileFormat = { extension: 'tsx', siblings: ['spec.tsx'] };
const TS: IFileFormat = { extension: 'ts', siblings: ['spec.ts'] };

export interface IKind {
  folder: string;
  artifactName: string;
  suffix: string;
  formats: IFileFormat[];
  /** Folders it may import, of its own context or of `src/shared/` (CTX-3). */
  imports: string[];
  /** Name of the main export, besides types and interfaces (CTX-5). */
  exportName: string | string[];
}

export const KINDS: IKind[] = [
  {
    folder: 'components',
    artifactName: '{kebab-case}',
    suffix: 'component',
    formats: [TSX_VISUAL, ASTRO_VISUAL],
    imports: ['components', 'hooks', 'schemas', 'utils'],
    exportName: '{FileName}',
  },
  {
    folder: 'screens',
    artifactName: '{kebab-case}',
    suffix: 'screen',
    formats: [TSX_VISUAL, ASTRO_VISUAL],
    imports: ['components', 'layouts', 'hooks', 'stores', 'providers', 'schemas', 'utils', 'i18n'],
    exportName: '{FileName}Screen',
  },
  {
    folder: 'layouts',
    artifactName: '{kebab-case}',
    suffix: 'layout',
    formats: [TSX_VISUAL, ASTRO_VISUAL],
    imports: ['components', 'hooks', 'providers', 'utils'],
    exportName: '{FileName}Layout',
  },
  {
    folder: 'providers',
    artifactName: '{kebab-case}',
    suffix: 'provider',
    formats: [TSX],
    imports: ['hooks', 'stores', 'utils'],
    exportName: '{FileName}Provider',
  },
  {
    folder: 'hooks',
    artifactName: 'use-{kebab-case}',
    suffix: 'hook',
    formats: [TS],
    imports: ['api', 'hooks', 'stores', 'schemas', 'utils'],
    exportName: '{fileName}',
  },
  {
    folder: 'stores',
    artifactName: '{kebab-case}',
    suffix: 'store',
    formats: [TS],
    imports: ['api', 'utils'],
    // `$note` is a store that is not a hook, such as the ones of nanostores.
    exportName: ['use{FileName}Store', '\\${fileName}'],
  },
  {
    folder: 'schemas',
    artifactName: '{kebab-case}',
    suffix: 'schema',
    formats: [TS],
    imports: ['utils'],
    exportName: '{fileName}Schema',
  },
  { folder: 'utils', artifactName: '{kebab-case}', suffix: 'util', formats: [TS], imports: ['utils'], exportName: '{fileName}' },
];

/** `api/{technology}/{name}/{name}.{technology}.ts` (CTX-6). Its exports have any name. */
export const TECHNOLOGIES = API_PROTOCOLS;

export const API_IMPORTS = ['utils'];

/** GraphQL documents, one in each folder of `api/graphql/` (CTX-6). */
export const DOCUMENTS = [
  { folder: 'queries', artifactName: '{kebab-case}-{kebab-case}', suffix: 'graphql-query', constant: 'QUERY' },
  { folder: 'mutations', artifactName: '{kebab-case}-{kebab-case}', suffix: 'graphql-mutation', constant: 'MUTATION' },
  { folder: 'fragments', artifactName: '{kebab-case}', suffix: 'graphql-fragment', constant: 'FRAGMENT' },
];

/** The three document folders, as a glob. */
export const DOCUMENT_FOLDERS = `api/graphql/{${DOCUMENTS.map(({ folder }) => folder).join(',')}}`;
