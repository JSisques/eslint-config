import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/imports/layers/', import.meta.url));
const RULE = 'project-structure/independent-modules';

const CONTEXT = 'src/contexts/plants';
const FILES = {
  domain: `${CONTEXT}/domain/aggregates/plant/plant.aggregate.ts`,
  application: `${CONTEXT}/application/ports/plant-notifier/plant-notifier.port.ts`,
  infrastructure: `${CONTEXT}/infrastructure/apis/gbif/plant-species/plant-species.adapter.ts`,
  transport: `${CONTEXT}/transport/rest/controllers/plant/plant.controller.ts`,
  grpc: `${CONTEXT}/transport/grpc/controllers/plant-grpc/plant-grpc.controller.ts`,
  trpc: `${CONTEXT}/transport/trpc/routers/plant/plant.router.ts`,
  sharedDomain: 'src/shared/domain/value-objects/tenant-id/tenant-id.vo.ts',
  sharedApplication: 'src/shared/application/ports/clock/clock.port.ts',
};
type Layer = keyof typeof FILES;

/** Lints `from` importing `to` through a relative path, keeping only independent-modules messages. */
async function lintImport(from: Layer, to: Layer) {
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

describe('layer import matrix (DDD-14)', () => {
  it.each<[Layer, Layer]>([
    ['application', 'domain'],
    ['infrastructure', 'domain'],
    ['infrastructure', 'application'],
    ['transport', 'domain'],
    ['transport', 'application'],
    ['grpc', 'domain'],
    ['grpc', 'application'],
    ['trpc', 'domain'],
    ['trpc', 'application'],
    ['domain', 'sharedDomain'],
    ['application', 'sharedApplication'],
    ['sharedApplication', 'sharedDomain'],
  ])('allows %s importing %s', async (from, to) => {
    expect(await lintImport(from, to)).toEqual([]);
  });

  it.each<[Layer, Layer]>([
    ['domain', 'application'],
    ['domain', 'infrastructure'],
    ['domain', 'transport'],
    ['application', 'infrastructure'],
    ['application', 'transport'],
    ['infrastructure', 'transport'],
    ['transport', 'infrastructure'],
    ['grpc', 'infrastructure'],
    ['trpc', 'infrastructure'],
    ['domain', 'sharedApplication'],
    ['sharedDomain', 'sharedApplication'],
  ])('errors when %s imports %s', async (from, to) => {
    const messages = await lintImport(from, to);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.severity).toBe(2);
  });
});
