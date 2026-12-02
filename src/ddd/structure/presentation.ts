import type { FolderRule } from './artifact.js';

interface IComponentFormat {
  /** Main file extension. */
  extension: string;
  /** Files required next to the main file, as `{main}.{sibling}` (REACT-2, ASTRO-4). */
  siblings: string[];
}

/** `.tsx` artifacts need a spec and a story (REACT-2); `.astro` ones a Container API spec (ASTRO-4). */
const TSX_VISUAL: IComponentFormat = { extension: 'tsx', siblings: ['spec.tsx', 'stories.tsx'] };
const ASTRO_VISUAL: IComponentFormat = { extension: 'astro', siblings: ['spec.ts'] };

interface IPresentationKind {
  folder: string;
  artifactName: string;
  suffix: string;
  formats: IComponentFormat[];
}

/** Grouping folders (DDD-27) and main file suffix per kind (DDD-28). */
const PRESENTATION_KINDS: IPresentationKind[] = [
  { folder: 'components', artifactName: '{kebab-case}', suffix: 'component', formats: [TSX_VISUAL, ASTRO_VISUAL] },
  { folder: 'screens', artifactName: '{kebab-case}', suffix: 'screen', formats: [TSX_VISUAL, ASTRO_VISUAL] },
  { folder: 'layouts', artifactName: '{kebab-case}', suffix: 'layout', formats: [TSX_VISUAL, ASTRO_VISUAL] },
  { folder: 'providers', artifactName: '{kebab-case}', suffix: 'provider', formats: [{ extension: 'tsx', siblings: ['spec.tsx'] }] },
  { folder: 'hooks', artifactName: 'use-{kebab-case}', suffix: 'hook', formats: [{ extension: 'ts', siblings: ['spec.ts'] }] },
  { folder: 'stores', artifactName: '{kebab-case}', suffix: 'store', formats: [{ extension: 'ts', siblings: ['spec.ts'] }] },
];

function presentationKind(kind: IPresentationKind): FolderRule {
  const mainFiles = kind.formats.map((format) => ({
    name: `{folder-name}.${kind.suffix}.${format.extension}`,
    enforceExistence: format.siblings.map((sibling) => `{node-name}.${sibling}`),
  }));
  const siblings = [...new Set(kind.formats.flatMap((format) => format.siblings))].map((sibling) => ({
    name: `{folder-name}.${kind.suffix}.${sibling}`,
  }));
  return {
    name: kind.folder,
    children: [{ name: kind.artifactName, children: [...mainFiles, ...siblings] }],
  };
}

/**
 * Frontend driving layer (DDD-22). Spec and story requirements depend only on the main file's
 * extension, so they live here with the rest of the presentation tree instead of being rebuilt by
 * each framework entry point.
 */
export const presentationLayer: FolderRule = {
  name: 'presentation',
  children: PRESENTATION_KINDS.map(presentationKind),
};
