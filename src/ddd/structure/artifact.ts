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
 * Use-case names are `{entity}-{action}`, with an entity of the context (DDD-19). Without entities yet,
 * any name of two words, so a new context can start by its commands.
 */
export function useCaseName(entities: string[]): string {
  return `${entities.length > 0 ? `(${entities.join('|')})` : '{kebab-case}'}-{kebab-case}`;
}

/**
 * One folder per artifact, named after it (DDD-2): `{name}/{name}.{suffix}.ts`, plus the spec when
 * DDD-9 requires one. Any other file in the folder is an error. `name` narrows the folder name.
 */
export function artifactFolder(kind: Pick<IArtifactKind, 'suffix' | 'spec'>, name = '{kebab-case}'): FolderRule {
  const main = `{folder-name}.${kind.suffix}.ts`;
  const spec = `{folder-name}.${kind.suffix}.spec.ts`;
  return {
    name,
    enforceExistence: kind.spec
      ? [`{node-name}.${kind.suffix}.ts`, `{node-name}.${kind.suffix}.spec.ts`]
      : [`{node-name}.${kind.suffix}.ts`],
    children: kind.spec ? [{ name: main }, { name: spec }] : [{ name: main }],
  };
}

export function kindFolder(kind: IArtifactKind, name?: string): FolderRule {
  return { name: kind.folder, children: [artifactFolder(kind, name)] };
}
