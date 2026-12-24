import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const QUERY_HANDLER = 'src/contexts/plants/application/queries/plant-find-by-id/plant-find-by-id.handler.ts';
const COMMAND_HANDLER = 'src/contexts/plants/application/commands/plant-create/plant-create.handler.ts';

const customMessages = async (file: string, code: string, severity: 'error' | 'warn' = 'error') =>
  (await lintText(ddd({ drivingLayer: 'transport', root: ROOT, severity }), code, file, ROOT)).filter((message) =>
    message.ruleId?.startsWith('jsisques/'),
  );

describe('ddd custom rules wiring', () => {
  it('DDD-5 errors on a query handler without PaginatedResult', async () => {
    const messages = await customMessages(
      QUERY_HANDLER,
      'export class PlantFindByIdHandler {\n  async execute(): Promise<number> {\n    return 1;\n  }\n}\n',
    );
    expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([
      ['jsisques/query-handler-returns-paginated-result', 2],
    ]);
  });

  it.each([
    'src/contexts/plants/domain/value-objects/plant-name/plant-name.vo.ts',
    'src/contexts/plants/domain/aggregates/plant/plant.aggregate.ts',
    'src/shared/domain/events/tenant-created/tenant-created.event.ts',
    'src/contexts/plants/application/commands/plant-create/plant-create.command.ts',
  ])('DDD-8 errors on positional constructor parameters in %s', async (file) => {
    const messages = await customMessages(file, 'export class Thing {\n  constructor(a: string, b: string) {}\n}\n');
    expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([
      ['jsisques/props-constructor', 2],
    ]);
  });

  it('DDD-8 leaves injection kinds alone', async () => {
    const code = 'export class PlantCreateHandler {\n  constructor(a: string, b: string) {}\n  async execute(): Promise<void> {}\n}\n';
    expect(await customMessages(COMMAND_HANDLER, code)).toEqual([]);
  });

  it('DDD-26 errors on an injected builder anywhere in src', async () => {
    const code = 'export class PlantCreateHandler {\n  constructor(private readonly builder: PlantBuilder) {}\n  async execute(): Promise<void> {}\n}\n';
    expect(
      (await customMessages(COMMAND_HANDLER, code)).map((message) => [message.ruleId, message.severity]),
    ).toEqual([['jsisques/no-injected-builder', 2]]);
  });

  it('DDD-26 errors on a builder that returns a view model', async () => {
    const file = 'src/contexts/plants/domain/builders/plant/plant.builder.ts';
    const code = 'export class PlantBuilder {\n  build(): PlantViewModel {\n    return x;\n  }\n}\n';
    expect((await customMessages(file, code)).map((message) => [message.ruleId, message.severity])).toEqual([
      ['jsisques/builder-builds-aggregate', 2],
    ]);
  });

  it.each([COMMAND_HANDLER, COMMAND_HANDLER.replace('.ts', '.spec.ts'), 'src/core/buses/buses.module.ts', 'src/main.ts'])(
    'DDD-32 errors on a parent import in %s',
    async (file) => {
      const messages = await customMessages(file, "import '../plant';\n");
      expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([['jsisques/no-parent-imports', 2]]);
    },
  );

  it('DDD-32 leaves files outside src and libraries alone', async () => {
    expect(await customMessages('test/app.e2e-spec.ts', "import '../src/app.module';\n")).toEqual([]);
    const library = ddd({ layout: 'library', drivingLayer: 'transport', root: ROOT });
    const messages = await lintText(library, "import '../plant';\n", 'src/domain/plant/plant.ts', ROOT);
    expect(messages.map((message) => message.ruleId)).not.toContain('jsisques/no-parent-imports');
  });

  it('DDD-5 ignores command handlers', async () => {
    const code = 'export class PlantCreateHandler {\n  async execute(): Promise<void> {}\n}\n';
    expect(await customMessages(COMMAND_HANDLER, code)).toEqual([]);
  });

  it('downgrades custom rules to warn with severity warn', async () => {
    const messages = await customMessages(
      QUERY_HANDLER,
      'export class PlantFindByIdHandler {\n  async execute(): Promise<number> {\n    return 1;\n  }\n}\n',
      'warn',
    );
    expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([
      ['jsisques/query-handler-returns-paginated-result', 1],
    ]);
  });
});
