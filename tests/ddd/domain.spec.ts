import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/ddd/domain/', import.meta.url));
const VALID = `${FIXTURES}valid`;
const INVALID = `${FIXTURES}invalid`;
const DOMAIN = 'src/contexts/plants/domain';
const RULE = 'project-structure/folder-structure';

const lintIn = async (root: string, file: string) =>
  (await lintText(ddd({ drivingLayer: 'transport', root }), 'export {};\n', `${DOMAIN}/${file}`, root)).filter(
    (message) => message.ruleId === RULE,
  );

describe('domain kinds (DDD-1, DDD-2, DDD-3, DDD-9, DDD-26)', () => {
  it.each([
    'aggregates/plant/plant.aggregate.ts',
    'aggregates/plant/plant.aggregate.spec.ts',
    'builders/plant/plant.builder.ts',
    'builders/plant/plant-builder.factory.ts',
    'builders/plant/plant.builder.spec.ts',
    'enums/plant-status/plant-status.enum.ts',
    'events/plant-created/plant-created.event.ts',
    'events/field-changed/plant-name-changed/plant-name-changed.event.ts',
    'exceptions/plant-not-found/plant-not-found.exception.ts',
    'interfaces/plant/plant.interface.ts',
    'primitives/plant/plant.primitives.ts',
    'repositories/plant-read/plant-read.repository.ts',
    'repositories/plant-write/plant-write.repository.ts',
    'value-objects/plant-name/plant-name.vo.ts',
    'value-objects/plant-name/plant-name.vo.spec.ts',
    'view-models/plant/plant.view-model.ts',
    'view-models/plant/plant.view-model.spec.ts',
    'constants/max-plants/max-plants.constants.ts',
  ])('accepts %s', async (file) => {
    expect(await lintIn(VALID, file)).toEqual([]);
  });

  it.each([
    ['DDD-1: .value-object.ts suffix', 'value-objects/plant-name/plant-name.value-object.ts'],
    ['DDD-9: aggregate without its spec', 'aggregates/plant/plant.aggregate.ts'],
    ['DDD-2: file name not matching its folder', 'aggregates/plant-update/plant-rename.aggregate.ts'],
    ['DDD-2: artifact without its own folder', 'aggregates/flat.aggregate.ts'],
    ['DDD-2: unknown kind folder', 'misc/plant/plant.misc.ts'],
    ['DDD-9: spec for a kind that needs none', 'enums/plant-status/plant-status.enum.spec.ts'],
    ['DDD-9: extra file in an artifact folder', 'enums/plant-status/plant-status.helper.ts'],
    ['DDD-3: events group outside the closed list', 'events/misc/plant-created/plant-created.event.ts'],
    ['DDD-26: builder folder without its factory', 'builders/plant/plant.builder.ts'],
  ])('warns on %s', async (_case, file) => {
    expect(await lintIn(INVALID, file)).toHaveLength(1);
  });
});
