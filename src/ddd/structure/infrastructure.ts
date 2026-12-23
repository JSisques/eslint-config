import { CACHE, MAIL, MESSAGING, persistenceList, STORAGE } from '../lists.js';
import { API_PROTOCOLS, type ApiProtocol, type IResolvedDddOptions } from '../options.js';
import { artifactFolder, type FolderRule, kindFolder } from './artifact.js';

const ENTITIES = kindFolder({ folder: 'entities', suffix: 'entity', spec: false });

/** A `{technology}/` folder with its own kinds plus mappers and repositories, `{entity}-{read|write}-{technology}`. */
function repositoryTechnology(technology: string, kinds: FolderRule[]): FolderRule {
  return {
    name: technology,
    children: [
      ...kinds,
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

/**
 * `persistence/{technology}/` holds entities, mappers and repositories (DDD-9). Kind folders follow
 * the gardenia-api baseline.
 */
const persistenceTechnology = (technology: string): FolderRule => repositoryTechnology(technology, [ENTITIES]);

/** One GraphQL operation per folder, named `{entity}-{action}` like use-cases (DDD-19, DDD-22). */
const operationsFolder = (folder: string, suffix: string): FolderRule => ({
  name: folder,
  children: [{ ...artifactFolder({ suffix, spec: false }), name: '{kebab-case}-{kebab-case}' }],
});

const responsesFolder = (protocol: ApiProtocol): FolderRule =>
  kindFolder({ folder: 'responses', suffix: `${protocol}-response`, spec: false });

/** Own kinds of each API protocol (DDD-22). */
const API_KINDS: Record<ApiProtocol, FolderRule[]> = {
  graphql: [
    operationsFolder('queries', 'graphql-query'),
    operationsFolder('mutations', 'graphql-mutation'),
    kindFolder({ folder: 'fragments', suffix: 'graphql-fragment', spec: false }),
    responsesFolder('graphql'),
  ],
  rest: [responsesFolder('rest')],
  'grpc-web': [ENTITIES],
  websocket: [ENTITIES],
};

/** Frontends reach their own backend through `api/{protocol}/`; backends have no such folder (DDD-22). */
function apiFolder(options: IResolvedDddOptions): FolderRule[] {
  if (!options.drivingLayers.includes('presentation')) return [];
  const protocols = options.api ?? API_PROTOCOLS;
  return [{ name: 'api', children: protocols.map((protocol) => repositoryTechnology(protocol, API_KINDS[protocol])) }];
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
      ...apiFolder(options),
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
