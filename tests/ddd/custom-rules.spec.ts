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
    'src/contexts/plants/domain/aggregates/plant/plant.aggregate.ts',
    'src/shared/domain/events/tenant-created/tenant-created.event.ts',
    'src/contexts/plants/domain/exceptions/plant-not-found/plant-not-found.exception.ts',
    'src/contexts/plants/domain/view-models/plant/plant.view-model.ts',
    'src/contexts/plants/application/commands/plant-create/plant-create.command.ts',
    'src/contexts/plants/application/queries/plant-find-by-id/plant-find-by-id.query.ts',
  ])('DDD-8 errors on constructors without a props object in %s', async (file) => {
    for (const params of ['a: string, b: string', 'value: string']) {
      const eventName = file.endsWith('.event.ts') ? "  static readonly EVENT_NAME = 'THING';\n" : '';
      const code = `export class Thing {\n${eventName}  constructor(${params}) {}\n}\n`;
      const messages = await customMessages(file, code);
      expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([
        ['jsisques/props-constructor', 2],
      ]);
    }
  });

  it.each(['src/contexts/plants', 'src/shared'])('DDD-8 lets value objects take a single value in %s', async (base) => {
    const file = `${base}/domain/value-objects/plant-name/plant-name.vo.ts`;
    const code = (params: string) => `export class PlantNameValueObject {\n  constructor(${params}) {}\n}\n`;
    expect(await customMessages(file, code('value: string'))).toEqual([]);
    expect(
      (await customMessages(file, code('a: string, b: string'), 'warn')).map((message) => [message.ruleId, message.severity]),
    ).toEqual([['jsisques/value-object-constructor', 1]]);
    expect(await customMessages(file.replace('.ts', '.spec.ts'), code('a: string, b: string'))).toEqual([]);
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

  const AGGREGATE = 'domain/aggregates/plant/plant.aggregate.ts';
  const VALUE_OBJECT = 'domain/value-objects/plant-id/plant-id.vo.ts';
  const STATIC_CREATE = 'export class Plant {\n  static create(): void {}\n}\n';
  const UNBRANDED = 'export class PlantIdValueObject extends UuidValueObject {}\n';
  const UNNAMED_LIMIT =
    'export class PlantIdValueObject extends StringValueObject {\n  declare protected readonly brand: typeof PlantIdValueObject;\n  constructor(value: string) {\n    super(value, { maxLength: 120 });\n  }\n}\n';
  const CONSTRUCTION = "import { Plant } from '@/contexts/plants/domain/aggregates/plant/plant.aggregate';\nnew Plant({});\n";

  it.each([
    COMMAND_HANDLER,
    COMMAND_HANDLER.replace('.ts', '.spec.ts'),
    'src/contexts/plants/application/services/write/plant-sync/plant-sync.service.ts',
    'src/contexts/plants/infrastructure/persistence/typeorm/mappers/plant-typeorm/plant-typeorm.mapper.ts',
    'src/contexts/plants/domain/builders/plant/plant.builder.spec.ts',
    'src/shared/application/services/write/plant-sync/plant-sync.service.ts',
  ])('DDD-26 errors on an aggregate constructed in %s', async (file) => {
    expect((await customMessages(file, CONSTRUCTION)).map((message) => [message.ruleId, message.severity])).toEqual([
      ['jsisques/aggregate-built-by-builder', 2],
    ]);
  });

  it('DDD-26 lets the builder construct its aggregate', async () => {
    expect(await customMessages('src/contexts/plants/domain/builders/plant/plant.builder.ts', CONSTRUCTION)).toEqual([]);
  });

  it('DDD-26 errors on an aggregate that constructs itself', async () => {
    const code = 'export class Plant {\n  copy(): Plant {\n    return new Plant();\n  }\n}\n';
    expect((await customMessages(`src/contexts/plants/${AGGREGATE}`, code)).map((message) => message.ruleId)).toEqual([
      'jsisques/aggregate-built-by-builder',
    ]);
  });

  it.each(['src/contexts/plants', 'src/shared'])('DDD-33 and DDD-34 apply in %s', async (base) => {
    expect(
      (await customMessages(`${base}/${AGGREGATE}`, STATIC_CREATE)).map((message) => [message.ruleId, message.severity]),
    ).toEqual([['jsisques/no-static-aggregate-methods', 2]]);
    expect(
      (await customMessages(`${base}/${VALUE_OBJECT}`, UNBRANDED)).map((message) => [message.ruleId, message.severity]),
    ).toEqual([['jsisques/value-object-brand', 2]]);
  });

  it.each(['src/contexts/plants', 'src/shared'])('DDD-15 checks the limits of a value object in %s, not its spec', async (base) => {
    expect(
      (await customMessages(`${base}/${VALUE_OBJECT}`, UNNAMED_LIMIT)).map((message) => [message.ruleId, message.severity]),
    ).toEqual([['jsisques/value-object-limits', 2]]);
    expect(await customMessages(`${base}/${VALUE_OBJECT.replace('.ts', '.spec.ts')}`, UNNAMED_LIMIT)).toEqual([]);
  });

  it('DDD-33 leaves static methods of value objects alone, and DDD-34 leaves specs alone', async () => {
    const branded =
      'export class PlantIdValueObject extends UuidValueObject {\n  declare protected readonly brand: typeof PlantIdValueObject;\n  static generate(): void {}\n}\n';
    expect(await customMessages(`src/contexts/plants/${VALUE_OBJECT}`, branded)).toEqual([]);
    expect(
      await customMessages(`src/contexts/plants/${VALUE_OBJECT.replace('.ts', '.spec.ts')}`, UNBRANDED),
    ).toEqual([]);
  });

  it.each([
    ['src/application/plant-create.ts', "import { Plant } from '../domain/plant.aggregate.js';\nnew Plant({});\n", 'jsisques/aggregate-built-by-builder'],
    [`src/${AGGREGATE}`, STATIC_CREATE, 'jsisques/no-static-aggregate-methods'],
    [`src/${VALUE_OBJECT}`, UNBRANDED, 'jsisques/value-object-brand'],
    [`src/${VALUE_OBJECT}`, UNNAMED_LIMIT, 'jsisques/value-object-limits'],
  ])('reports %s in a library, with the configured severity', async (file, code, rule) => {
    const library = ddd({ layout: 'library', drivingLayer: 'transport', root: ROOT, severity: 'warn' });
    const messages = (await lintText(library, code, file, ROOT)).filter((message) => message.ruleId?.startsWith('jsisques/'));
    expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([[rule, 1]]);
  });

  it('DDD-37 only accepts the props as a type of an aggregate, not in its spec or in a library', async () => {
    const code = 'export interface IPlantProps {\n  name: string;\n}\nexport interface IPlantChanges {\n  name?: string;\n}\n';
    for (const base of ['src/contexts/plants', 'src/shared']) {
      for (const [severity, level] of [['error', 2], ['warn', 1]] as const) {
        const messages = await customMessages(`${base}/${AGGREGATE}`, code, severity);
        expect(messages.map(({ ruleId, severity, message }) => [ruleId, severity, message])).toEqual([
          [
            'jsisques/aggregate-props-only',
            level,
            "DDD-37: the only type an aggregate file declares is `IPlantProps`; derive it from `IPlantProps`, for example `Partial<Pick<IPlantProps, 'title'>>`.",
          ],
        ]);
      }
      expect(await customMessages(`${base}/${AGGREGATE.replace('.ts', '.spec.ts')}`, code)).toEqual([]);
    }
    const library = ddd({ layout: 'library', drivingLayer: 'transport', root: ROOT });
    const messages = await lintText(library, code, `src/${AGGREGATE}`, ROOT);
    expect(messages.map((message) => message.ruleId)).not.toContain('jsisques/aggregate-props-only');
  });

  const PLAIN_COMMAND = 'export class PlantCreateCommand {\n  readonly name: string;\n}\n';
  const VALUE_OBJECT_INPUT =
    "import type { PlantNameValueObject } from './plant-name.vo';\nexport interface IPlantCreateInput {\n  name: PlantNameValueObject;\n}\n";

  it.each(['src/contexts/plants', 'src/shared', 'src'])('DDD-35 applies to commands and their inputs in %s', async (base) => {
    const config = ddd({ layout: base === 'src' ? 'library' : 'application', drivingLayer: 'transport', root: ROOT, severity: 'warn' });
    const lint = async (file: string, code: string) =>
      (await lintText(config, code, `${base}/application/${file}`, ROOT))
        .filter((message) => message.ruleId?.startsWith('jsisques/'))
        .map((message) => [message.ruleId, message.severity]);
    const command = 'commands/plant-create/plant-create';
    const query = 'queries/plant-find-by-id/plant-find-by-id';
    expect(await lint(`${command}.command.ts`, PLAIN_COMMAND)).toEqual([['jsisques/command-value-objects', 1]]);
    expect(await lint(`${command}.input.ts`, VALUE_OBJECT_INPUT)).toEqual([['jsisques/command-input-plain-values', 1]]);
    expect(await lint(`${query}.query.ts`, PLAIN_COMMAND)).toEqual([]);
    expect(await lint(`${query}.input.ts`, VALUE_OBJECT_INPUT)).toEqual([]);
  });

  const BAD_RESULT =
    "import type { PlantViewModel } from './plant.view-model';\nexport interface IPlantCreateResult {\n  plant: PlantViewModel;\n}\n";

  it.each(['src/contexts/plants', 'src/shared', 'src'])('DDD-4 applies to the result of a command in %s', async (base) => {
    for (const [severity, level] of [['error', 2], ['warn', 1]] as const) {
      const config = ddd({ layout: base === 'src' ? 'library' : 'application', drivingLayer: 'transport', root: ROOT, severity });
      const file = `${base}/application/commands/plant-create/plant-create.result.ts`;
      const messages = (await lintText(config, BAD_RESULT, file, ROOT)).filter((message) => message.ruleId?.startsWith('jsisques/'));
      expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([
        ['jsisques/command-result-minimal', level],
        ['jsisques/command-result-minimal', level],
      ]);
    }
  });

  const BAD_EVENT = `import type { NoteTitleValueObject } from './note-title.vo';
export class NoteCreatedEvent {
  readonly note: NoteTitleValueObject;
  metadata = () => ({ aggregateType: 'Note' });
}
`;
  const TYPED_AGGREGATE = "export class NoteAggregate {\n  create(): object {\n    return { aggregateType: 'Note' };\n  }\n}\n";

  it.each(['src/contexts/notes', 'src/shared', 'src'])('DDD-36 applies to events and aggregates in %s', async (base) => {
    const config = ddd({ layout: base === 'src' ? 'library' : 'application', drivingLayer: 'transport', root: ROOT, severity: 'warn' });
    const lint = async (file: string, code: string) =>
      (await lintText(config, code, `${base}/${file}`, ROOT))
        .filter((message) => message.ruleId?.startsWith('jsisques/'))
        .map((message) => [message.ruleId, message.severity]);
    for (const folder of ['note-created', 'field-changed/note-created']) {
      const file = `domain/events/${folder}/note-created.event`;
      expect(await lint(`${file}.ts`, BAD_EVENT)).toEqual([
        ['jsisques/event-plain-data', 1],
        ['jsisques/event-name', 1],
        ['jsisques/event-data', 1],
        ['jsisques/event-data', 1],
        ['jsisques/aggregate-type-from-class', 1],
      ]);
      expect(await lint(`${file}.spec.ts`, BAD_EVENT)).toEqual([]);
    }
    const aggregate = 'domain/aggregates/note/note.aggregate';
    expect(await lint(`${aggregate}.ts`, TYPED_AGGREGATE)).toEqual([['jsisques/aggregate-type-from-class', 1]]);
    for (const file of [
      `${aggregate}.spec.ts`,
      'infrastructure/persistence/typeorm/mappers/note-typeorm/note-typeorm.mapper.ts',
      'transport/rest/controllers/note/note.controller.ts',
    ]) {
      expect(await lint(file, TYPED_AGGREGATE)).toEqual([]);
    }
  });

  const TOOL = 'transport/mcp/tools/note-create/note-create.tool.ts';
  const INPUT = 'transport/graphql/dtos/note-create-graphql-request/note-create-graphql.request.dto.ts';

  it.each([
    [TOOL, 'export class NoteCreateTool {\n  readonly name = "create-note";\n  serializeResult(): void {}\n}\n', 'jsisques/mcp-tool-name'],
    [INPUT, '@InputType()\nexport class NoteCreateGraphqlRequestDto {}\n', 'jsisques/graphql-input-name'],
  ])('DDD-19 checks the published name in %s, but not in a library', async (file, code, rule) => {
    for (const base of ['src/contexts/notes', 'src/shared']) {
      const messages = await customMessages(`${base}/${file}`, code, 'warn');
      expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([[rule, 1]]);
    }
    const library = ddd({ layout: 'library', drivingLayer: 'transport', root: ROOT });
    const messages = await lintText(library, code, `src/${file}`, ROOT);
    expect(messages.map((message) => message.ruleId)).not.toContain(rule);
  });

  it('DDD-41 checks the entities of MikroORM in contexts and in shared, not the ones of other technologies or a library', async () => {
    const entity = (table: string) =>
      `import { defineEntity } from '@mikro-orm/core';\nexport const NoteEntity = defineEntity({\n  name: 'Noet',\n${table}  tableName: 'notes',\n});\n`;
    const file = 'infrastructure/persistence/mikro-orm/entities/note/note.entity.ts';
    for (const base of ['src/contexts/notes', 'src/shared']) {
      for (const [severity, level] of [['error', 2], ['warn', 1]] as const) {
        const messages = await customMessages(`${base}/${file}`, entity(''), severity);
        expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([
          ['jsisques/entity-names', level],
          ['jsisques/entity-names', level],
        ]);
      }
      expect(await customMessages(`${base}/${file.replace('mikro-orm', 'typeorm')}`, entity(''))).toEqual([]);
    }
    const inherited = entity('  // eslint-disable-next-line jsisques/entity-names -- inherited table\n');
    expect(await customMessages(`src/contexts/notes/${file}`, inherited)).toHaveLength(1);
    const library = ddd({ layout: 'library', drivingLayer: 'transport', root: ROOT });
    const messages = await lintText(library, entity(''), `src/${file}`, ROOT);
    expect(messages.map((message) => message.ruleId)).not.toContain('jsisques/entity-names');
  });

  const LEAKING_MAPPER = 'export class NoteMapper {\n  toResponse(note: Note): NoteResponseDto {\n    return note;\n  }\n}\n';

  it.each(['src/contexts/notes', 'src/shared', 'src'])('DDD-20 applies to MCP tools and transport mappers in %s', async (base) => {
    const config = ddd({ layout: base === 'src' ? 'library' : 'application', drivingLayer: 'transport', root: ROOT, severity: 'warn' });
    const lint = async (file: string, code: string) =>
      (await lintText(config, code, `${base}/${file}`, ROOT))
        .filter((message) => message.ruleId?.startsWith('jsisques/'))
        .map((message) => [message.ruleId, message.severity]);
    const tool = 'transport/mcp/tools/note-find/note-find.tool';
    expect(await lint(`${tool}.ts`, 'export class NoteFindTool {\n  readonly name = "note-find";\n}\n')).toEqual([['jsisques/mcp-tool-serialize-result', 1]]);
    expect(await lint(`${tool}.spec.ts`, 'export class NoteFindTool {}\n')).toEqual([]);
    for (const protocol of ['rest', 'graphql', 'mcp', 'trpc']) {
      const mapper = `transport/${protocol}/mappers/note-${protocol}/note-${protocol}.mapper.ts`;
      expect(await lint(mapper, LEAKING_MAPPER)).toEqual([['jsisques/mapper-writes-each-field', 1]]);
    }
    for (const file of [
      'transport/graphql/resolvers/note/note.resolver.ts',
      'infrastructure/persistence/typeorm/mappers/note-typeorm/note-typeorm.mapper.ts',
    ]) {
      expect(await lint(file, LEAKING_MAPPER)).toEqual([]);
    }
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
