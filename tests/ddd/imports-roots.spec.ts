import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/imports/roots/', import.meta.url));
const RULE = 'project-structure/independent-modules';

const FILES = {
  main: 'src/main.ts',
  contextsModule: 'src/contexts/contexts.module.ts',
  plantsModule: 'src/contexts/plants/plants.module.ts',
  plantsDomain: 'src/contexts/plants/domain/aggregates/plant/plant.aggregate.ts',
  plantsApplication: 'src/contexts/plants/application/ports/plant-notifier/plant-notifier.port.ts',
  plantsTransport: 'src/contexts/plants/transport/rest/controllers/plant/plant.controller.ts',
  qrDomain: 'src/contexts/qr/domain/aggregates/qr/qr.aggregate.ts',
  coreLogger: 'src/core/logging/logger.ts',
  coreConfig: 'src/core/config/app-config.ts',
  sharedDomain: 'src/shared/domain/value-objects/tenant-id/tenant-id.vo.ts',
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

describe('core, shared and composition roots (DDD-24)', () => {
  it.each<[File, File]>([
    ['plantsApplication', 'coreLogger'],
    ['plantsTransport', 'coreLogger'],
    ['coreLogger', 'coreConfig'],
    ['coreLogger', 'sharedDomain'],
    ['main', 'plantsTransport'],
    ['main', 'qrDomain'],
    ['contextsModule', 'plantsModule'],
    ['plantsModule', 'plantsTransport'],
    ['plantsModule', 'plantsDomain'],
    ['plantsModule', 'coreLogger'],
    ['plantsModule', 'sharedDomain'],
  ])('allows %s importing %s', async (from, to) => {
    expect(await lintImport(from, to)).toEqual([]);
  });

  it.each<[File, File]>([
    ['plantsDomain', 'coreLogger'],
    ['sharedDomain', 'coreLogger'],
    ['coreLogger', 'plantsDomain'],
    ['plantsModule', 'qrDomain'],
  ])('warns when %s imports %s', async (from, to) => {
    expect(await lintImport(from, to)).toHaveLength(1);
  });
});
