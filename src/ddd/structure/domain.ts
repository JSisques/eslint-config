import { artifactFolder, type FolderRule, type IArtifactKind, kindFolder } from './artifact.js';

/** Domain kinds with the spec requirement of DDD-9 (suffixes: DDD-1, DDD-2). */
const DOMAIN_KINDS: IArtifactKind[] = [
  { folder: 'aggregates', suffix: 'aggregate', spec: true },
  { folder: 'enums', suffix: 'enum', spec: false },
  { folder: 'exceptions', suffix: 'exception', spec: false },
  { folder: 'interfaces', suffix: 'interface', spec: false },
  { folder: 'primitives', suffix: 'primitives', spec: false },
  { folder: 'repositories', suffix: 'repository', spec: false },
  { folder: 'value-objects', suffix: 'vo', spec: true },
  { folder: 'view-models', suffix: 'view-model', spec: true },
  { folder: 'constants', suffix: 'constants', spec: false },
];

const EVENT = { suffix: 'event', spec: false };

/** `events/` allows only the `field-changed/` group (DDD-3). */
const eventsFolder: FolderRule = {
  name: 'events',
  children: [artifactFolder(EVENT), { name: 'field-changed', children: [artifactFolder(EVENT)] }],
};

/** Builder folder: builder, its factory and the builder spec are all required (DDD-26). */
const buildersFolder: FolderRule = {
  name: 'builders',
  children: [
    {
      name: '{kebab-case}',
      enforceExistence: ['{node-name}.builder.ts', '{node-name}-builder.factory.ts', '{node-name}.builder.spec.ts'],
      children: [
        { name: '{folder-name}.builder.ts' },
        { name: '{folder-name}-builder.factory.ts' },
        { name: '{folder-name}.builder.spec.ts' },
      ],
    },
  ],
};

export const domainLayer: FolderRule = {
  name: 'domain',
  children: [...DOMAIN_KINDS.map((kind) => kindFolder(kind)), eventsFolder, buildersFolder],
};
