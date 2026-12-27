import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import type { ISeverityOptions } from '../src/index.js';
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

const ids = async (file: string, code: string, rules: string[], options: ISeverityOptions = {}) =>
  (await lintText(nestjs(options), code, file, ROOT))
    .filter((message) => message.ruleId !== null && rules.includes(message.ruleId))
    .map((message) => [message.ruleId, message.severity]);

describe('nestjs entry point', () => {
  it('includes base (D3)', async () => {
    expect(await ids(DOMAIN, 'export interface Plant { id: string }\n', ['@typescript-eslint/naming-convention'])).toEqual([
      ['@typescript-eslint/naming-convention', 2],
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

    it('errors on a command handler without decorator and interface', async () => {
      const code = 'export class PlantCreateHandler {\n  async execute(): Promise<void> {}\n}\n';
      expect(await ids(COMMAND_HANDLER, code, ['jsisques/cqrs-handler-wiring'])).toEqual([
        ['jsisques/cqrs-handler-wiring', 2],
        ['jsisques/cqrs-handler-wiring', 2],
      ]);
    });

    it('checks query handlers against IQueryHandler with PaginatedResult', async () => {
      const code = `@QueryHandler(PlantFindByIdQuery)
export class PlantFindByIdHandler implements IQueryHandler<PlantFindByIdQuery, PlantViewModel> {}
`;
      expect(await ids(QUERY_HANDLER, code, ['jsisques/cqrs-handler-wiring'])).toEqual([['jsisques/cqrs-handler-wiring', 2]]);
    });
  });

  describe('NEST-2: no @nestjs/* in domain', () => {
    it.each([DOMAIN, SHARED_DOMAIN])('errors in %s', async (file) => {
      const code = "import { Injectable } from '@nestjs/common';\nexport const decorator = Injectable;\n";
      expect(await ids(file, code, ['no-restricted-imports'])).toEqual([['no-restricted-imports', 2]]);
    });

    it('allows @nestjs/* outside domain', async () => {
      expect(await ids(COMMAND_HANDLER, WIRED_COMMAND_HANDLER, ['no-restricted-imports'])).toEqual([]);
    });
  });

  describe('DDD-18: the write side never depends on the query bus', () => {
    describe.each([
      ['QueryBus', "import { QueryBus } from '@nestjs/cqrs';\nexport const bus = QueryBus;\n"],
      ['QUERY_BUS', "import { QUERY_BUS } from '@jsisques/nestjs-kit/cqrs';\nexport const bus = QUERY_BUS;\n"],
    ])('%s', (_name, code) => {
      it.each([COMMAND_HANDLER, WRITE_SERVICE])('is an error in %s', async (file) => {
        expect(await ids(file, code, ['no-restricted-imports'])).toEqual([['no-restricted-imports', 2]]);
      });

      it('is allowed on the read side', async () => {
        expect(await ids(QUERY_HANDLER, code, ['no-restricted-imports'])).toEqual([]);
      });
    });

    it('allows CommandBus on the write side', async () => {
      const commandBus =
        "import { CommandBus } from '@nestjs/cqrs';\nimport { COMMAND_BUS } from '@jsisques/nestjs-kit/cqrs';\nexport const buses = [CommandBus, COMMAND_BUS];\n";
      expect(await ids(COMMAND_HANDLER, commandBus, ['no-restricted-imports'])).toEqual([]);
    });
  });

  describe('NEST-3: a route answers with a response DTO', () => {
    const RULE = 'jsisques/transport-response-dto';
    const code = "import { Get } from '@nestjs/common';\nexport class Note {\n  @Get()\n  find(): NoteViewModel {\n    return x;\n  }\n}\n";

    it.each(['src/contexts/notes', 'src/shared'])('checks the REST controllers of %s', async (base) => {
      const controller = `${base}/transport/rest/controllers/note/note.controller.ts`;
      expect(await ids(controller, code, [RULE])).toEqual([[RULE, 2]]);
      expect(await ids(controller, code, [RULE], { severity: 'warn' })).toEqual([[RULE, 1]]);
      expect(await ids(controller.replace('.ts', '.spec.ts'), code, [RULE])).toEqual([]);
      expect(await ids(`${base}/transport/graphql/resolvers/note/note.resolver.ts`, code, [RULE])).toEqual([]);
    });
  });

  describe('NEST-4: a module declares its groups as constants', () => {
    const RULE = 'jsisques/module-constants';
    const code = "import { Module } from '@nestjs/common';\n@Module({ providers: [Note] })\nexport class NotesModule {}\n";

    it.each([
      'src/app.module.ts',
      'src/contexts/contexts.module.ts',
      'src/contexts/notes/notes.module.ts',
      'src/core/buses/buses.module.ts',
      'src/shared/shared.module.ts',
    ])('checks %s', async (file) => {
      expect(await ids(file, code, [RULE])).toEqual([[RULE, 2]]);
      expect(await ids(file, code, [RULE], { severity: 'warn' })).toEqual([[RULE, 1]]);
    });

    it('does not check other files', async () => {
      expect(await ids('src/contexts/notes/notes.ts', code, [RULE])).toEqual([]);
    });

    it('takes the constants of the file together with ddd()', async () => {
      const grouped = `import { Module } from '@nestjs/common';
const COMMAND_HANDLERS = [String];
const INFRASTRUCTURE_ENTITIES = [Number];
const INFRASTRUCTURE_MODULES = [Reflect.ownKeys(INFRASTRUCTURE_ENTITIES)];
@Module({ imports: [...INFRASTRUCTURE_MODULES], providers: [...COMMAND_HANDLERS] })
export class PlantsModule {}
`;
      // The folder structure writes a cache file in the root, which other specs share.
      const config = [...nestjs(), ...ddd({ root: ROOT }), { rules: { 'project-structure/folder-structure': 'off' as const } }];
      expect(await lintText(config, grouped, 'src/contexts/plants/plants.module.ts', ROOT)).toEqual([]);
    });
  });

  describe('severity option', () => {
    it('downgrades our own rules to warnings with severity warn', async () => {
      const code = 'export class PlantCreateHandler {\n  async execute(): Promise<void> {}\n}\n';
      expect(await ids(COMMAND_HANDLER, code, ['jsisques/cqrs-handler-wiring'], { severity: 'warn' })).toEqual([
        ['jsisques/cqrs-handler-wiring', 1],
        ['jsisques/cqrs-handler-wiring', 1],
      ]);
      const domainCode = "import { Injectable } from '@nestjs/common';\nexport const decorator = Injectable;\n";
      expect(await ids(DOMAIN, domainCode, ['no-restricted-imports'], { severity: 'warn' })).toEqual([
        ['no-restricted-imports', 1],
      ]);
      expect(
        await ids(DOMAIN, 'export interface Plant { id: string }\n', ['@typescript-eslint/naming-convention'], {
          severity: 'warn',
        }),
      ).toEqual([['@typescript-eslint/naming-convention', 1]]);
    });

    it('leaves upstream preset severities untouched with severity warn', async () => {
      const code = 'export const value: any = 1;\n';
      expect(
        (await lintText(nestjs({ severity: 'warn' }), code, 'src/file.ts')).map((message) => [
          message.ruleId,
          message.severity,
        ]),
      ).toEqual([['@typescript-eslint/no-explicit-any', 2]]);
    });
  });
});
