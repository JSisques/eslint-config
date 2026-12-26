import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const RULE = 'project-structure/folder-structure';

const COMMAND = ['command', 'input', 'handler', 'result', 'handler.spec'];
const QUERY = ['query', 'input', 'handler', 'handler.spec'];

/** Every file a use-case folder needs, so that only its name can be an error. */
const PLACES: Record<string, (name: string) => string[]> = {
  commands: (name) => COMMAND.map((suffix) => `application/commands/${name}/${name}.${suffix}.ts`),
  queries: (name) => QUERY.map((suffix) => `application/queries/${name}/${name}.${suffix}.ts`),
  tools: (name) => ['tool', 'tool.spec'].map((suffix) => `transport/mcp/tools/${name}/${name}.${suffix}.ts`),
  schemas: (name) => [`transport/mcp/schemas/${name}/${name}.schema.ts`],
  'trpc schemas': (name) => [`transport/trpc/schemas/${name}/${name}.schema.ts`],
  'rest requests': (name) => [`transport/rest/dtos/${name}-rest-request/${name}-rest.request.dto.ts`],
  'graphql requests': (name) => [`transport/graphql/dtos/${name}-graphql-request/${name}-graphql.request.dto.ts`],
  'grpc requests': (name) => [`transport/grpc/dtos/${name}-grpc-request/${name}-grpc.request.dto.ts`],
};

let root: string;

const write = (file: string): void => {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), 'export {};\n');
};

beforeAll(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'use-case-names-')));
  write('src/contexts/notes/domain/aggregates/note/note.aggregate.ts');
  write('src/contexts/orders/domain/aggregates/order/order.aggregate.ts');
  write('src/contexts/orders/domain/aggregates/order-line/order-line.aggregate.ts');
  write('src/contexts/reports/domain/view-models/report/report.view-model.ts');
  write('src/contexts/drafts/drafts.module.ts');
  write('src/shared/domain/aggregates/tenant/tenant.aggregate.ts');
  write('src/shared/domain/view-models/locale/locale.view-model.ts');
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

const lint = async (base: string, place: string, name: string) => {
  const files = PLACES[place]!(name).map((file) => `src/${base}/${file}`);
  files.forEach(write);
  const messages = await lintText(ddd({ drivingLayer: 'transport', root }), 'export {};\n', files[0]!, root);
  return messages.filter((message) => message.ruleId === RULE);
};

describe.each(Object.keys(PLACES))('names of %s start with an entity of the context (DDD-19)', (place) => {
  it.each([
    ['contexts/notes', 'note-create'],
    ['contexts/notes', 'note-find-by-criteria'],
    ['contexts/orders', 'order-create'],
    ['contexts/orders', 'order-line-add'],
    ['contexts/reports', 'report-find'],
    ['contexts/drafts', 'create-draft'],
    ['shared', 'tenant-create'],
    ['shared', 'locale-find'],
  ])('in %s accepts %s', async (base, name) => {
    expect(await lint(base, place, name)).toEqual([]);
  });

  it.each([
    ['contexts/notes', 'create-note', 'note'],
    ['contexts/notes', 'notes-find', 'note'],
    ['contexts/notes', 'note', 'note'],
    ['contexts/notes', 'order-create', 'note'],
    ['contexts/orders', 'create-order-line', 'order-line|order'],
    ['contexts/reports', 'find-report', 'report'],
    ['shared', 'note-create', 'locale|tenant'],
  ])('in %s rejects %s and lists the entities', async (base, name, entities) => {
    const messages = await lint(base, place, name);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain(`(${entities})-`);
  });
});

it('services keep their names (DDD-3, DDD-5)', async () => {
  const files = ['service', 'service.spec'].map(
    (suffix) => `src/contexts/notes/application/services/write/assert-note-exists/assert-note-exists.${suffix}.ts`,
  );
  files.forEach(write);
  const messages = await lintText(ddd({ drivingLayer: 'transport', root }), 'export {};\n', files[0]!, root);
  expect(messages.filter((message) => message.ruleId === RULE)).toEqual([]);
});
