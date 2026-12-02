import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import nestjs, { ddd } from '../src/nestjs.js';
import { lintText } from './helpers/lint.js';

const ROOT = fileURLToPath(new URL('./fixtures/ddd/contents/', import.meta.url));
const COMMAND_HANDLER = 'src/contexts/plants/application/commands/plant-create/plant-create.handler.ts';
const QUERY_HANDLER = 'src/contexts/plants/application/queries/plant-find-by-id/plant-find-by-id.handler.ts';
const WRITE_SERVICE = 'src/contexts/plants/application/services/write/assert-plant-exists/assert-plant-exists.service.ts';
const DOMAIN = 'src/contexts/plants/domain/aggregates/plant/plant.aggregate.ts';
const SHARED_DOMAIN = 'src/shared/domain/value-objects/tenant-id/tenant-id.vo.ts';

const WIRED_COMMAND_HANDLER = `import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { PlantCreateCommand } from './plant-create.command';
@CommandHandler(PlantCreateCommand)
export class PlantCreateHandler implements ICommandHandler<PlantCreateCommand> {
  async execute(command: PlantCreateCommand): Promise<void> {
    void command;
  }
}
`;

const ids = async (file: string, code: string, rules: string[]) =>
  (await lintText(nestjs, code, file, ROOT))
    .filter((message) => message.ruleId !== null && rules.includes(message.ruleId))
    .map((message) => [message.ruleId, message.severity]);

describe('nestjs entry point', () => {
  it('includes base (D3)', async () => {
    expect(await ids(DOMAIN, 'export interface Plant { id: string }\n', ['@typescript-eslint/naming-convention'])).toEqual([
      ['@typescript-eslint/naming-convention', 1],
    ]);
  });

  it('re-exports ddd preconfigured with drivingLayer transport (DDD-22)', () => {
    const settings = ddd({ root: ROOT }).find((config) => config.settings)?.settings;
    expect(settings?.['jsisques']).toEqual({ drivingLayer: 'transport' });
  });

  describe('NEST-1: CQRS handlers are wired with @nestjs/cqrs', () => {
    it('accepts a wired command handler', async () => {
      expect(await ids(COMMAND_HANDLER, WIRED_COMMAND_HANDLER, ['jsisques/cqrs-handler-wiring'])).toEqual([]);
    });

    it('warns on a command handler without decorator and interface', async () => {
      const code = 'export class PlantCreateHandler {\n  async execute(): Promise<void> {}\n}\n';
      expect(await ids(COMMAND_HANDLER, code, ['jsisques/cqrs-handler-wiring'])).toEqual([
        ['jsisques/cqrs-handler-wiring', 1],
        ['jsisques/cqrs-handler-wiring', 1],
      ]);
    });

    it('checks query handlers against IQueryHandler with PaginatedResult', async () => {
      const code = `@QueryHandler(PlantFindByIdQuery)
export class PlantFindByIdHandler implements IQueryHandler<PlantFindByIdQuery, PlantViewModel> {}
`;
      expect(await ids(QUERY_HANDLER, code, ['jsisques/cqrs-handler-wiring'])).toEqual([['jsisques/cqrs-handler-wiring', 1]]);
    });
  });

  describe('NEST-2: no @nestjs/* in domain', () => {
    it.each([DOMAIN, SHARED_DOMAIN])('warns in %s', async (file) => {
      const code = "import { Injectable } from '@nestjs/common';\nexport const decorator = Injectable;\n";
      expect(await ids(file, code, ['no-restricted-imports'])).toEqual([['no-restricted-imports', 1]]);
    });

    it('allows @nestjs/* outside domain', async () => {
      expect(await ids(COMMAND_HANDLER, WIRED_COMMAND_HANDLER, ['no-restricted-imports'])).toEqual([]);
    });
  });

  describe('DDD-18: the write side never depends on the query bus', () => {
    const code = "import { QueryBus } from '@nestjs/cqrs';\nexport const bus = QueryBus;\n";

    it.each([COMMAND_HANDLER, WRITE_SERVICE])('warns on QueryBus in %s', async (file) => {
      expect(await ids(file, code, ['no-restricted-imports'])).toEqual([['no-restricted-imports', 1]]);
    });

    it('allows QueryBus on the read side', async () => {
      expect(await ids(QUERY_HANDLER, code, ['no-restricted-imports'])).toEqual([]);
    });

    it('allows CommandBus on the write side', async () => {
      const commandBus = "import { CommandBus } from '@nestjs/cqrs';\nexport const bus = CommandBus;\n";
      expect(await ids(COMMAND_HANDLER, commandBus, ['no-restricted-imports'])).toEqual([]);
    });
  });
});
