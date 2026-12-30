import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const RULE = 'no-restricted-syntax';
const DOMAIN = 'src/contexts/plants/domain/view-models/plant/plant.view-model.ts';
const AGGREGATE = 'src/contexts/plants/domain/aggregates/plant/plant.aggregate.ts';
const SHARED_DOMAIN = 'src/shared/domain/value-objects/tenant-id/tenant-id.vo.ts';
const APPLICATION = 'src/contexts/plants/application/services/write/plant-water/plant-water.service.ts';

const lint = async (file: string, code: string, severity: 'error' | 'warn' = 'error') =>
  (await lintText(ddd({ drivingLayer: 'transport', root: ROOT, severity }), code, file, ROOT)).filter(
    (message) => message.ruleId === RULE,
  );

describe('domain never reads the clock (DDD-11)', () => {
  it.each([
    ['Date.now()', DOMAIN, 'export class PlantViewModel {\n  at = Date.now();\n}\n'],
    ['new Date() without arguments', DOMAIN, 'export class PlantViewModel {\n  at = new Date();\n}\n'],
    ['new Date() in an aggregate', AGGREGATE, 'export class PlantAggregate {\n  water(): void {\n    this.record(PlantWateredEvent, { at: new Date() });\n  }\n}\n'],
    ['new Date() in the shared kernel domain', SHARED_DOMAIN, 'export class TenantIdValueObject {\n  at = new Date();\n}\n'],
  ])('errors on %s', async (_case, file, code) => {
    const messages = await lint(file, code);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.severity).toBe(2);
  });

  it.each([
    ['new Date(value) in domain', DOMAIN, 'export class PlantViewModel {\n  at = new Date(0);\n}\n'],
    ['Date.now() outside domain', APPLICATION, 'export class PlantWaterService {\n  at = Date.now();\n}\n'],
  ])('allows %s', async (_case, file, code) => {
    expect(await lint(file, code)).toEqual([]);
  });

  it('downgrades to warn with severity warn', async () => {
    const messages = await lint(DOMAIN, 'export class PlantViewModel {\n  at = Date.now();\n}\n', 'warn');
    expect(messages[0]?.severity).toBe(1);
  });
});
