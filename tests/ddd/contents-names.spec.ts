import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { type DrivingLayer, ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const COMPOSITION = 'project-structure/file-composition';
const EXPORT = 'jsisques/named-export';
const TOKEN = 'jsisques/injection-token';

interface ILintOptions {
  severity?: 'error' | 'warn';
  drivingLayer?: DrivingLayer;
}

const lint = async (path: string, code: string, { severity = 'error', drivingLayer = 'transport' }: ILintOptions = {}) => {
  const library = !/^src\/(contexts|shared)\//.test(path);
  const config = ddd({ layout: library ? 'library' : 'application', drivingLayer, root: ROOT, severity });
  return (await lintText(config, code, path, ROOT))
    .filter(({ ruleId }) => ruleId === COMPOSITION || ruleId === EXPORT || ruleId === TOKEN)
    .map((message) => [message.ruleId, message.severity]);
};

const CLASSES = [
  ['domain/view-models/note/note.view-model.ts', 'NoteViewModel'],
  ['domain/exceptions/note-not-found/note-not-found.exception.ts', 'NoteNotFoundException'],
  ['application/services/write/assert-note-exists/assert-note-exists.service.ts', 'AssertNoteExistsService'],
  [
    'infrastructure/persistence/mikro-orm/repositories/note-read-mikro-orm/note-read-mikro-orm.repository.ts',
    'NoteReadMikroOrmRepository',
  ],
  ['infrastructure/persistence/mikro-orm/entities/note/note.entity.ts', 'NoteEntity'],
  ['infrastructure/persistence/mikro-orm/mappers/note/note.mapper.ts', 'NoteMapper'],
  ['infrastructure/contexts/tags/note-tag/note-tag.adapter.ts', 'NoteTagAdapter'],
  ['infrastructure/apis/gbif/note-species/note-species.adapter.ts', 'NoteSpeciesAdapter'],
  ['infrastructure/messaging/kafka/note-created/note-created.publisher.ts', 'NoteCreatedPublisher'],
  ['infrastructure/cache/redis/note/note.cache.ts', 'NoteCache'],
  ['infrastructure/storage/s3/note-photo/note-photo.storage.ts', 'NotePhotoStorage'],
  ['infrastructure/mail/resend/note-reminder/note-reminder.mailer.ts', 'NoteReminderMailer'],
  ['transport/rest/mappers/note-rest/note-rest.mapper.ts', 'NoteRestMapper'],
  ['transport/rest/controllers/note/note.controller.ts', 'NoteController'],
  ['transport/grpc/controllers/note-grpc/note-grpc.controller.ts', 'NoteGrpcController'],
  ['transport/trpc/routers/note/note.router.ts', 'NoteRouter'],
  ['transport/trpc/mappers/note-trpc/note-trpc.mapper.ts', 'NoteTrpcMapper'],
  ['transport/graphql/resolvers/note/note.resolver.ts', 'NoteResolver'],
  ['transport/graphql/registries/note/note.registry.ts', 'NoteRegistry'],
  ['transport/mcp/tools/note-create/note-create.tool.ts', 'NoteCreateTool'],
  ['transport/kafka/consumers/note-created/note-created.consumer.ts', 'NoteCreatedConsumer'],
  ['transport/cron/jobs/note-cleanup/note-cleanup.job.ts', 'NoteCleanupJob'],
  ['transport/cli/notes-import/notes-import.cli.ts', 'NotesImportCli'],
  ['transport/shared/guards/jwt-auth/jwt-auth.guard.ts', 'JwtAuthGuard'],
  ['transport/shared/strategies/jwt/jwt.strategy.ts', 'JwtStrategy'],
  ['transport/shared/exception-filters/notes/notes.exception-filter.ts', 'NotesExceptionFilter'],
  ['notes.module.ts', 'NotesModule'],
] as const;

const READ = 'domain/repositories/note-read/note-read.repository.ts';
const PORT = 'application/ports/note-notifier/note-notifier.port.ts';
const ENTITY = 'infrastructure/persistence/mikro-orm/entities/note/note.entity.ts';

const symbol = (name: string, text = name) => `export const ${name} = Symbol('${text}');\n`;
const READ_TOKEN = symbol('NOTE_READ_REPOSITORY_TOKEN');
const PORT_TOKEN = symbol('NOTE_NOTIFIER_PORT_TOKEN');

describe.each(['src/contexts/notes', 'src/shared', 'src'])('exported names in %s (DDD-40)', (base) => {
  it.each(CLASSES)('takes the class of %s from the file', async (file, name) => {
    const path = `${base}/${file}`;
    const free = "const MAX = 1;\nclass Helper {}\nexport interface IProps {\n  id: string;\n}\nexport const make = () => 1;\n";
    expect(await lint(path, `${free}export class ${name} {}\n`)).toEqual([]);
    expect(await lint(path, 'export class Foo {}\n')).toEqual([[COMPOSITION, 2]]);
    expect(await lint(path, 'export class Foo {}\n', { severity: 'warn' })).toEqual([[COMPOSITION, 1]]);
    expect(await lint(path, `export class ${name} {}\nexport class Foo {}\n`)).toEqual([[COMPOSITION, 2]]);
    expect(await lint(path.replace(/\.ts$/, '.spec.ts'), 'export class Foo {}\n')).toEqual([]);
  });

  it.each([
    ['domain/primitives/note/note.primitives.ts', 'export interface INotePrimitives {}\n', 'export interface Foo {}\n'],
    [READ, `${READ_TOKEN}export type INoteReadRepository = IReadRepository<string>;\n`, `${READ_TOKEN}export type Foo = 1;\n`],
    [READ, `${READ_TOKEN}export interface INoteReadRepository {}\n`, `${READ_TOKEN}export interface Foo {}\n`],
    [PORT, `${PORT_TOKEN}export type INoteNotifierPort = IPort<string>;\n`, `${PORT_TOKEN}export type Foo = 1;\n`],
    [PORT, `${PORT_TOKEN}export interface INoteNotifierPort {}\n`, `${PORT_TOKEN}export interface Foo {}\n`],
    [ENTITY, 'export const NoteEntity = defineEntity({});\n', 'export const Foo = defineEntity({});\n'],
    [
      'transport/mcp/schemas/note-create/note-create.schema.ts',
      'export const noteCreateSchema = z.strictObject({});\n',
      'export const Foo = z.strictObject({});\n',
    ],
    [
      'transport/trpc/schemas/note-create/note-create.schema.ts',
      'export const noteCreateSchema = z.strictObject({});\n',
      'export const Foo = z.strictObject({});\n',
    ],
  ])('requires the export of %s: %j', async (file, valid, invalid) => {
    const path = `${base}/${file}`;
    expect(await lint(path, valid)).toEqual([]);
    expect(await lint(path, `export interface IOther {}\n${valid}`)).toEqual([]);
    expect(await lint(path, invalid)).toEqual([[EXPORT, 2]]);
    expect(await lint(path, invalid, { severity: 'warn' })).toEqual([[EXPORT, 1]]);
    expect(await lint(path.replace(/\.ts$/, '.spec.ts'), invalid)).toEqual([]);
  });

  it.each([
    [READ, 'export interface INoteReadRepository {}\n', 'NOTE_READ_REPOSITORY_TOKEN'],
    [PORT, 'export interface INoteNotifierPort {}\n', 'NOTE_NOTIFIER_PORT_TOKEN'],
  ])('checks the token of %s', async (file, contract, token) => {
    const path = `${base}/${file}`;
    // The contracts of a library may be base types that nobody injects.
    const missing = (severity: number) => (base === 'src' ? [] : [[TOKEN, severity]]);
    expect(await lint(path, contract)).toEqual(missing(2));
    expect(await lint(path, contract, { severity: 'warn' })).toEqual(missing(1));
    expect(await lint(path, contract + symbol(token.replace('_TOKEN', '')))).toEqual(missing(2));
    expect(await lint(path, contract + symbol(token, 'other'))).toEqual([[TOKEN, 2]]);
  });
});

describe('exported names in a library of a frontend (DDD-40)', () => {
  const api = 'src/infrastructure/api/rest';
  const lintFrontend = (path: string, code: string) => lint(path, code, { drivingLayer: 'presentation' });

  it.each([
    [`${api}/repositories/note-read-rest/note-read-rest.repository.ts`, 'NoteReadRestRepository'],
    [`${api}/mappers/note-rest/note-rest.mapper.ts`, 'NoteRestMapper'],
  ])('takes the class of %s from the file', async (path, name) => {
    expect(await lintFrontend(path, `export class ${name} {}\n`)).toEqual([]);
    expect(await lintFrontend(path, 'export class Foo {}\n')).toEqual([[COMPOSITION, 2]]);
  });

  it.each(['api/websocket', 'persistence/indexed-db'])('does not check the entities of %s', async (folder) => {
    const path = `src/infrastructure/${folder}/entities/note/note.entity.ts`;
    expect(await lintFrontend(path, 'export interface IFoo {}\n')).toEqual([]);
  });
});
