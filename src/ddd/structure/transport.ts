import { MESSAGING } from '../lists.js';
import { artifactFolder, type FolderRule, type IArtifactKind, kindFolder } from './artifact.js';

const MAPPERS: IArtifactKind = { folder: 'mappers', suffix: 'mapper', spec: true };

function responseFolder(protocol: string): FolderRule {
  return {
    name: `{kebab-case}-${protocol}-response`,
    children: [{ name: `{kebab-case}-${protocol}.response.dto.ts` }],
  };
}

/**
 * DTO names carry the protocol and `.request` / `.response`, with no grouping folder under `dtos/`
 * (DDD-20). Requests are `{entity}-{action}` (DDD-19). The plugin cannot tie the file name to the
 * folder name minus `-request`, so both are checked against the same pattern instead.
 */
function dtosFolder(protocol: string): FolderRule {
  return {
    name: 'dtos',
    children: [
      {
        name: `{kebab-case}-{kebab-case}-${protocol}-request`,
        children: [{ name: `{kebab-case}-{kebab-case}-${protocol}.request.dto.ts` }],
      },
      responseFolder(protocol),
    ],
  };
}

function protocolFolder(protocol: string, children: FolderRule[]): FolderRule {
  return { name: protocol, children: [kindFolder(MAPPERS), ...children] };
}

/** Kinds per protocol, from the driving table of DDD-9. */
function protocolFolders(): FolderRule[] {
  return [
    protocolFolder('rest', [kindFolder({ folder: 'controllers', suffix: 'controller', spec: true }), dtosFolder('rest')]),
    protocolFolder('graphql', [
      kindFolder({ folder: 'resolvers', suffix: 'resolver', spec: true }),
      kindFolder({ folder: 'enums', suffix: 'graphql-enum', spec: false }),
      kindFolder({ folder: 'registries', suffix: 'registry', spec: true }),
      dtosFolder('graphql'),
    ]),
    protocolFolder('grpc', [dtosFolder('grpc')]),
    protocolFolder('mcp', [
      kindFolder({ folder: 'tools', suffix: 'tool', spec: true }),
      kindFolder({ folder: 'schemas', suffix: 'schema', spec: false }),
      // Only responses: the requests of MCP are its schemas (DDD-20).
      { name: 'dtos', children: [responseFolder('mcp')] },
    ]),
    protocolFolder('websocket', []),
    protocolFolder('sse', []),
    // `.cli.ts`, never `.command.ts`: that suffix is reserved for application commands (DDD-9).
    protocolFolder('cli', [artifactFolder({ suffix: 'cli', spec: true })]),
    protocolFolder('cron', [kindFolder({ folder: 'jobs', suffix: 'job', spec: true })]),
    ...MESSAGING.map((technology) =>
      protocolFolder(technology, [kindFolder({ folder: 'consumers', suffix: 'consumer', spec: true })]),
    ),
  ];
}

/** Pieces used by several protocols; protocol-specific kinds are an error here (DDD-21). */
const sharedFolder: FolderRule = {
  name: 'shared',
  children: [
    kindFolder({ folder: 'guards', suffix: 'guard', spec: true }),
    kindFolder({ folder: 'decorators', suffix: 'decorator', spec: true }),
    kindFolder({ folder: 'strategies', suffix: 'strategy', spec: true }),
    kindFolder({ folder: 'exception-filters', suffix: 'exception-filter', spec: true }),
    kindFolder({ folder: 'constants', suffix: 'constants', spec: false }),
  ],
};

export const transportLayer: FolderRule = {
  name: 'transport',
  children: [...protocolFolders(), sharedFolder],
};
