import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/imports/contexts/', import.meta.url));
const MODULES = 'project-structure/independent-modules';
const TYPE_ONLY = '@typescript-eslint/no-restricted-imports';

const ADAPTER = 'src/contexts/plants/infrastructure/contexts/qr/plant-qr/plant-qr.adapter.ts';
const HANDLER = 'src/contexts/plants/application/commands/plant-create/plant-create.handler.ts';

/** Relative specifier from the adapter folder to `src/contexts/...`. */
const fromAdapter = (target: string) => `../../../../../${target}`;

async function lint(file: string, code: string, severity: 'error' | 'warn' = 'error') {
  const messages = await lintText(ddd({ drivingLayer: 'transport', root: ROOT, severity }), code, file, ROOT);
  return messages.filter((message) => message.ruleId === MODULES || message.ruleId === TYPE_ONLY);
}

describe('imports between contexts (DDD-25)', () => {
  it.each([
    ['a command through a relative path', `import { Value } from '${fromAdapter('qr/application/commands/qr-create/qr-create.command')}';`],
    ['a query through a path alias', "import { Value } from '@/contexts/qr/application/queries/qr-find-by-id/qr-find-by-id.query';"],
    ['a view model as a type (relative)', `import type { Value } from '${fromAdapter('qr/domain/view-models/qr/qr.view-model')}';`],
    ['a view model as a type (alias)', "import type { Value } from '@/contexts/qr/domain/view-models/qr/qr.view-model';"],
    ['its own domain through a path alias', "import { Value } from '@/contexts/plants/domain/aggregates/plant/plant.aggregate';"],
  ])('lets the adapter import %s', async (_case, statement) => {
    expect(await lint(ADAPTER, `${statement}\nexport type Copy = Value;\n`)).toEqual([]);
  });

  it.each([
    ['a view model as a value (relative)', `import { Value } from '${fromAdapter('qr/domain/view-models/qr/qr.view-model')}';`, TYPE_ONLY],
    ['a view model as a value (alias)', "import { Value } from '@/contexts/qr/domain/view-models/qr/qr.view-model';", TYPE_ONLY],
    ['a handler of the target', `import { Value } from '${fromAdapter('qr/application/commands/qr-create/qr-create.handler')}';`, MODULES],
    ['an aggregate of the target (alias)', "import { Value } from '@/contexts/qr/domain/aggregates/qr/qr.aggregate';", MODULES],
  ])('errors when the adapter imports %s', async (_case, statement, ruleId) => {
    const messages = await lint(ADAPTER, `${statement}\nexport type Copy = Value;\n`);
    expect(messages.map((message) => message.ruleId)).toEqual([ruleId]);
    expect(messages[0]?.severity).toBe(2);
  });

  it('errors when a file outside infrastructure/contexts imports another context', async () => {
    const code = "import { Value } from '@/contexts/qr/application/commands/qr-create/qr-create.command';\nexport type Copy = Value;\n";
    expect((await lint(HANDLER, code)).map((message) => message.ruleId)).toEqual([MODULES]);
  });

  const CONTRACT = '@/contexts/qr/application/integration-events/qr-created/qr-created.integration-event';
  const consumer = (technology: string) =>
    `src/contexts/plants/transport/${technology}/consumers/qr-created/qr-created.consumer.ts`;
  const importing = (specifier: string) => `import { Value } from '${specifier}';\nexport type Copy = Value;\n`;
  const ruleIds = async (file: string, specifier: string) =>
    (await lint(file, importing(specifier))).map((message) => message.ruleId);

  it.each([
    ['bullmq', CONTRACT],
    ['kafka', CONTRACT],
    ['bullmq', '../../../../../qr/application/integration-events/qr-created/qr-created.integration-event'],
    ['bullmq', '@/contexts/plants/application/commands/plant-create/plant-create.handler'],
    ['bullmq', '@/contexts/plants/domain/aggregates/plant/plant.aggregate'],
    ['bullmq', '@/shared/application/integration-events/tenant-created/tenant-created.integration-event'],
    ['bullmq', '@/core/config/config'],
  ])('lets a %s consumer import %s (DDD-38)', async (technology, specifier) => {
    expect(await ruleIds(consumer(technology), specifier)).toEqual([]);
  });

  it.each([
    '@/contexts/qr/application/commands/qr-create/qr-create.command',
    '@/contexts/qr/domain/aggregates/qr/qr.aggregate',
    '@/contexts/qr/infrastructure/persistence/typeorm/entities/qr/qr.entity',
    '@/contexts/plants/infrastructure/contexts/qr/plant-qr/plant-qr.adapter',
  ])('errors when a consumer imports %s', async (specifier) => {
    expect(await ruleIds(consumer('bullmq'), specifier)).toEqual([MODULES]);
  });

  it.each([
    HANDLER,
    ADAPTER,
    'src/contexts/plants/infrastructure/persistence/typeorm/repositories/plant-write-typeorm/plant-write-typeorm.repository.ts',
    'src/contexts/plants/transport/rest/controllers/plant/plant.controller.ts',
    'src/contexts/plants/transport/bullmq/mappers/plant/plant.mapper.ts',
    'src/shared/transport/bullmq/consumers/qr-created/qr-created.consumer.ts',
  ])('errors when %s imports the contract of a context it does not belong to', async (file) => {
    expect(await ruleIds(file, CONTRACT)).toEqual([MODULES]);
  });

  it('lets a command handler import the contract of its own context', async () => {
    const own = '@/contexts/plants/application/integration-events/plant-created/plant-created.integration-event';
    expect(await ruleIds(HANDLER, own)).toEqual([]);
  });

  const OWN_CONTRACT = 'src/contexts/plants/application/integration-events/plant-created/plant-created.integration-event.ts';
  const SHARED_CONTRACT = 'src/shared/application/integration-events/tenant-created/tenant-created.integration-event.ts';

  it.each([
    [OWN_CONTRACT, '@/contexts/plants/domain/aggregates/plant/plant.aggregate'],
    [OWN_CONTRACT, '../../../domain/aggregates/plant/plant.aggregate'],
    [OWN_CONTRACT, '@/contexts/plants/application/integration-events/plant-moved/plant-moved.integration-event'],
    [OWN_CONTRACT, CONTRACT],
    [OWN_CONTRACT, '@/shared/domain/interfaces/base/base.interface'],
    [OWN_CONTRACT, '@/core/config/config'],
    [SHARED_CONTRACT, '@/shared/domain/interfaces/base/base.interface'],
  ])('errors when the contract %s imports %s (DDD-38)', async (file, specifier) => {
    expect(await ruleIds(file, specifier)).toEqual([MODULES]);
  });

  it.each([OWN_CONTRACT, SHARED_CONTRACT])('lets the contract %s import a package', async (file) => {
    expect(await ruleIds(file, 'eslint')).toEqual([]);
  });

  it('downgrades type-only and module rules to warn with severity warn', async () => {
    const statement = `import { Value } from '${fromAdapter('qr/domain/view-models/qr/qr.view-model')}';`;
    const messages = await lint(ADAPTER, `${statement}\nexport type Copy = Value;\n`, 'warn');
    expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([[TYPE_ONLY, 1]]);
  });
});
