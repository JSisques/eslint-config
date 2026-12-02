import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/imports/cqrs/', import.meta.url));
const RULE = 'project-structure/independent-modules';
const CONTEXT = 'src/contexts/plants';

const FILES = {
  readRepository: `${CONTEXT}/domain/repositories/plant-read/plant-read.repository.ts`,
  writeRepository: `${CONTEXT}/domain/repositories/plant-write/plant-write.repository.ts`,
  aggregate: `${CONTEXT}/domain/aggregates/plant/plant.aggregate.ts`,
  queryHandler: `${CONTEXT}/application/queries/plant-find-by-id/plant-find-by-id.handler.ts`,
  query: `${CONTEXT}/application/queries/plant-find-by-id/plant-find-by-id.query.ts`,
  commandHandler: `${CONTEXT}/application/commands/plant-create/plant-create.handler.ts`,
  readService: `${CONTEXT}/application/services/read/enrich-plant/enrich-plant.service.ts`,
  writeService: `${CONTEXT}/application/services/write/assert-plant-exists/assert-plant-exists.service.ts`,
  port: `${CONTEXT}/application/ports/plant-notifier/plant-notifier.port.ts`,
};
type File = keyof typeof FILES;

async function lintImport(from: File, to: File) {
  const depth = FILES[from].split('/').length - 1;
  const specifier = `${'../'.repeat(depth)}${FILES[to].replace(/\.ts$/, '')}`;
  const messages = await lintText(
    ddd({ drivingLayer: 'transport', root: ROOT }),
    `import { value } from '${specifier}';\nexport const copy = value;\n`,
    FILES[from],
    ROOT,
  );
  return messages.filter((message) => message.ruleId === RULE);
}

describe('each CQRS side only imports its own repositories (DDD-18)', () => {
  it.each<[File, File]>([
    ['queryHandler', 'readRepository'],
    ['queryHandler', 'query'],
    ['queryHandler', 'readService'],
    ['readService', 'readRepository'],
    ['commandHandler', 'writeRepository'],
    ['commandHandler', 'writeService'],
    ['commandHandler', 'aggregate'],
    ['writeService', 'writeRepository'],
    ['commandHandler', 'port'],
  ])('allows %s importing %s', async (from, to) => {
    expect(await lintImport(from, to)).toEqual([]);
  });

  it.each<[File, File]>([
    ['queryHandler', 'writeRepository'],
    ['readService', 'writeRepository'],
    ['commandHandler', 'readRepository'],
    ['writeService', 'readRepository'],
    ['commandHandler', 'query'],
    ['writeService', 'queryHandler'],
  ])('warns when %s imports %s', async (from, to) => {
    expect(await lintImport(from, to)).toHaveLength(1);
  });
});
