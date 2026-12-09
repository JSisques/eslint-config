import { CACHE, MAIL, MESSAGING, persistenceList, STORAGE } from '../lists.js';
import type { IResolvedDddOptions } from '../options.js';
import { artifactFolder, type FolderRule, kindFolder } from './artifact.js';

/**
 * `persistence/{technology}/` holds entities, mappers and repositories (DDD-9). Kind folders follow
 * the gardenia-api baseline. Repository implementations are `{entity}-{read|write}-{technology}`.
 */
function persistenceTechnology(technology: string): FolderRule {
  return {
    name: technology,
    children: [
      kindFolder({ folder: 'entities', suffix: 'entity', spec: false }),
      kindFolder({ folder: 'mappers', suffix: 'mapper', spec: true }),
      {
        name: 'repositories',
        children: [
          { ...artifactFolder({ suffix: 'repository', spec: true }), name: `{kebab-case}-(read|write)-${technology}` },
        ],
      },
    ],
  };
}

/** A category with a closed `{technology}/` level and one artifact kind (DDD-21). */
function technologyCategory(folder: string, technologies: string[], suffix: string): FolderRule {
  return {
    name: folder,
    children: technologies.map((technology) => ({
      name: technology,
      children: [artifactFolder({ suffix, spec: true })],
    })),
  };
}

/** Third-party APIs: `{provider}` is free but kebab-case (DDD-21). */
const apisFolder: FolderRule = {
  name: 'apis',
  children: [{ name: '{kebab-case}', children: [artifactFolder({ suffix: 'adapter', spec: true })] }],
};

/**
 * Adapters to other contexts of the same application: `contexts/{target}/` where `{target}` exists
 * and is not the own context (DDD-21). Omitted entirely when there is no other context.
 */
function contextsFolder(targets: string[]): FolderRule[] {
  if (targets.length === 0) return [];
  return [
    {
      name: 'contexts',
      children: targets.map((target) => ({ name: target, children: [artifactFolder({ suffix: 'adapter', spec: true })] })),
    },
  ];
}

export function infrastructureLayer(options: IResolvedDddOptions, targets: string[] = []): FolderRule {
  return {
    name: 'infrastructure',
    children: [
      ...contextsFolder(targets),
      { name: 'persistence', children: persistenceList(options.drivingLayers).map(persistenceTechnology) },
      technologyCategory('messaging', MESSAGING, 'publisher'),
      technologyCategory('cache', CACHE, 'cache'),
      technologyCategory('storage', STORAGE, 'storage'),
      technologyCategory('mail', MAIL, 'mailer'),
      apisFolder,
      kindFolder({ folder: 'constants', suffix: 'constants', spec: false }),
    ],
  };
}
