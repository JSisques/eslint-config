import { artifactFolder, type FolderRule, kindFolder } from './artifact.js';

/** Use-case names are `{entity}-{action}` (DDD-19): at least two kebab-case segments. */
const USE_CASE_NAME = '{kebab-case}-{kebab-case}';

/** A use-case folder holds exactly these files, all required (DDD-6, DDD-6b). */
function useCaseFolder(suffixes: string[]): FolderRule {
  return {
    name: USE_CASE_NAME,
    enforceExistence: suffixes.map((suffix) => `{node-name}.${suffix}.ts`),
    children: suffixes.map((suffix) => ({ name: `{folder-name}.${suffix}.ts` })),
  };
}

/** Commands return a minimal `.result.ts` (DDD-4, DDD-6). */
const commandsFolder: FolderRule = {
  name: 'commands',
  children: [useCaseFolder(['command', 'input', 'handler', 'result', 'handler.spec'])],
};

/** Queries have no `.result.ts`: they return `PaginatedResult` (DDD-5, DDD-6b). */
const queriesFolder: FolderRule = {
  name: 'queries',
  children: [useCaseFolder(['query', 'input', 'handler', 'handler.spec'])],
};

const SERVICE = { suffix: 'service', spec: true };

/**
 * Services always sit under `read/` or `write/` (DDD-3). Assert services exist only on the write side:
 * a query never throws not-found (DDD-5).
 */
const servicesFolder: FolderRule = {
  name: 'services',
  children: [
    { name: 'read', children: [{ ...artifactFolder(SERVICE), name: '(?!assert-){kebab-case}' }] },
    { name: 'write', children: [artifactFolder(SERVICE)] },
  ],
};

/**
 * The public contracts of the events other contexts read: definitions, without a spec (DDD-38). The
 * plugin reads `{folder-name}` of `note-created-v2` as `note-created-v-2`, so it cannot tie the file
 * to the folder of a later version: `jsisques/integration-event-contract` does it.
 */
const integrationEventsFolder: FolderRule = {
  name: 'integration-events',
  children: [
    // First: the first matching name wins, and `{kebab-case}` also matches a version.
    { name: '{kebab-case}-v\\d+', children: [{ name: '{kebab-case}-v\\d+.integration-event.ts' }] },
    artifactFolder({ suffix: 'integration-event', spec: false }),
  ],
};

export const applicationLayer: FolderRule = {
  name: 'application',
  children: [
    commandsFolder,
    queriesFolder,
    servicesFolder,
    kindFolder({ folder: 'ports', suffix: 'port', spec: false }),
    kindFolder({ folder: 'constants', suffix: 'constants', spec: false }),
    integrationEventsFolder,
  ],
};
