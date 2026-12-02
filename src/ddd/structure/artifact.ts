import type { FolderStructureConfig } from 'eslint-plugin-project-structure';

export type FolderRule = NonNullable<FolderStructureConfig['rules']>[string];

export interface IArtifactKind {
  /** Kind folder, for example `aggregates`. */
  folder: string;
  /** Main file suffix without extension, for example `aggregate` for `{name}.aggregate.ts`. */
  suffix: string;
  /** Whether DDD-9 requires a co-located spec. */
  spec: boolean;
}

/**
 * One folder per artifact, named after it (DDD-2): `{name}/{name}.{suffix}.ts`, plus the spec when
 * DDD-9 requires one. Any other file in the folder is an error.
 */
export function artifactFolder(kind: Pick<IArtifactKind, 'suffix' | 'spec'>): FolderRule {
  const main = `{folder-name}.${kind.suffix}.ts`;
  const spec = `{folder-name}.${kind.suffix}.spec.ts`;
  return {
    name: '{kebab-case}',
    enforceExistence: kind.spec
      ? [`{node-name}.${kind.suffix}.ts`, `{node-name}.${kind.suffix}.spec.ts`]
      : [`{node-name}.${kind.suffix}.ts`],
    children: kind.spec ? [{ name: main }, { name: spec }] : [{ name: main }],
  };
}

export function kindFolder(kind: IArtifactKind): FolderRule {
  return { name: kind.folder, children: [artifactFolder(kind)] };
}
