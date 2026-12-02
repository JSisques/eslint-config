import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/ddd/context-adapters/', import.meta.url));
const MULTI = `${FIXTURES}multi`;
const SINGLE = `${FIXTURES}single`;
const RULE = 'project-structure/folder-structure';

const lintIn = async (root: string, file: string) =>
  (await lintText(ddd({ drivingLayer: 'transport', root }), 'export {};\n', file, root)).filter(
    (message) => message.ruleId === RULE,
  );

describe('infrastructure/contexts/{target} (DDD-21)', () => {
  it.each([
    'src/contexts/plants/infrastructure/contexts/qr/plant-qr/plant-qr.adapter.ts',
    'src/contexts/plants/infrastructure/contexts/qr/plant-qr/plant-qr.adapter.spec.ts',
    'src/contexts/qr/infrastructure/contexts/plants/qr-plant/qr-plant.adapter.ts',
  ])('accepts an adapter to another existing context: %s', async (file) => {
    expect(await lintIn(MULTI, file)).toEqual([]);
  });

  it('rejects an adapter to its own context', async () => {
    const file = 'src/contexts/plants/infrastructure/contexts/plants/plant-self/plant-self.adapter.ts';
    expect(await lintIn(MULTI, file)).toHaveLength(1);
  });

  it('rejects an adapter to a context that does not exist', async () => {
    const file = 'src/contexts/plants/infrastructure/contexts/qrr/plant-qr/plant-qr.adapter.ts';
    expect(await lintIn(MULTI, file)).toHaveLength(1);
  });

  it('requires the adapter spec (DDD-9)', async () => {
    const file = 'src/contexts/qr/infrastructure/contexts/spaces/qr-space/qr-space.adapter.ts';
    expect(await lintIn(MULTI, file)).toHaveLength(1);
  });

  it('rejects infrastructure/contexts/ in a project with a single context', async () => {
    const file = 'src/contexts/plants/infrastructure/contexts/qr/plant-qr/plant-qr.adapter.ts';
    expect(await lintIn(SINGLE, file)).toHaveLength(1);
  });
});
