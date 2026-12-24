import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/ddd/transport/', import.meta.url));
const VALID = `${FIXTURES}valid`;
const INVALID = `${FIXTURES}invalid`;
const TRANSPORT = 'src/contexts/plants/transport';
const RULE = 'project-structure/folder-structure';

const lintIn = async (root: string, file: string) =>
  (await lintText(ddd({ drivingLayer: 'transport', root }), 'export {};\n', `${TRANSPORT}/${file}`, root)).filter(
    (message) => message.ruleId === RULE,
  );

describe('transport (DDD-9, DDD-20, DDD-21)', () => {
  it.each([
    'rest/controllers/plant/plant.controller.ts',
    'rest/dtos/plant-rest-response/plant-rest.response.dto.ts',
    'graphql/dtos/plant-create-graphql-request/plant-create-graphql.request.dto.ts',
    'graphql/resolvers/plant/plant.resolver.ts',
    'graphql/enums/plant-status/plant-status.graphql-enum.ts',
    'graphql/registries/plant/plant.registry.ts',
    'graphql/mappers/plant-graphql/plant-graphql.mapper.ts',
    'mcp/tools/plant-create/plant-create.tool.ts',
    'mcp/schemas/plant-create/plant-create.schema.ts',
    'mcp/dtos/plant-mcp-response/plant-mcp.response.dto.ts',
    'kafka/consumers/plant-created/plant-created.consumer.ts',
    'cron/jobs/plant-watering/plant-watering.job.ts',
    'cli/plants-import/plants-import.cli.ts',
    'shared/guards/jwt-auth/jwt-auth.guard.ts',
    'shared/exception-filters/plants/plants.exception-filter.ts',
    'shared/constants/refresh-token-cookie/refresh-token-cookie.constants.ts',
  ])('accepts %s', async (file) => {
    expect(await lintIn(VALID, file)).toEqual([]);
  });

  it.each([
    ['DDD-21: protocol outside the list (http)', 'http/controllers/plant/plant.controller.ts'],
    ['DDD-21: protocol-specific kind under shared/', 'shared/controllers/plant/plant.controller.ts'],
    ['DDD-20: grouping folder under dtos/', 'rest/dtos/requests/plant-create-rest-request/plant-create-rest.request.dto.ts'],
    ['DDD-20: DTO named after another protocol', 'rest/dtos/plant-graphql-response/plant-graphql.response.dto.ts'],
    ['DDD-19/DDD-20: request DTO without an action', 'rest/dtos/plant-rest-request/plant-rest.request.dto.ts'],
    ['DDD-20: request DTO in MCP', 'mcp/dtos/plant-create-mcp-request/plant-create-mcp.request.dto.ts'],
    ['DDD-9: controller without its spec', 'rest/controllers/plant/plant.controller.ts'],
    ['DDD-9: CLI command must use .cli.ts', 'cli/plants-import/plants-import.command.ts'],
  ])('warns on %s', async (_case, file) => {
    expect(await lintIn(INVALID, file)).toHaveLength(1);
  });
});
