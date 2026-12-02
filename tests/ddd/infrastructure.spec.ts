import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import type { DrivingLayer } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/ddd/infrastructure/', import.meta.url));
const VALID = `${FIXTURES}valid`;
const FRONTEND = `${FIXTURES}frontend`;
const INVALID = `${FIXTURES}invalid`;
const INFRASTRUCTURE = 'src/contexts/plants/infrastructure';
const RULE = 'project-structure/folder-structure';

const lintIn = async (root: string, file: string, drivingLayer: DrivingLayer = 'transport') =>
  (await lintText(ddd({ drivingLayer, root }), 'export {};\n', `${INFRASTRUCTURE}/${file}`, root)).filter(
    (message) => message.ruleId === RULE,
  );

describe('infrastructure categories (DDD-9, DDD-21, DDD-22)', () => {
  it.each([
    'persistence/typeorm/entities/plant/plant.entity.ts',
    'persistence/typeorm/mappers/plant-typeorm/plant-typeorm.mapper.ts',
    'persistence/typeorm/mappers/plant-typeorm/plant-typeorm.mapper.spec.ts',
    'persistence/typeorm/repositories/plant-write-typeorm/plant-write-typeorm.repository.ts',
    'persistence/typeorm/repositories/plant-write-typeorm/plant-write-typeorm.repository.spec.ts',
    'messaging/kafka/plant-created/plant-created.publisher.ts',
    'cache/redis/plant/plant.cache.ts',
    'storage/s3/plant-photo/plant-photo.storage.ts',
    'mail/resend/plant-reminder/plant-reminder.mailer.ts',
    'apis/gbif/plant-species-search/plant-species-search.adapter.ts',
    'constants/default-page-size/default-page-size.constants.ts',
  ])('accepts %s', async (file) => {
    expect(await lintIn(VALID, file)).toEqual([]);
  });

  it('accepts a frontend persistence protocol with drivingLayer presentation (DDD-22)', async () => {
    const file = 'persistence/graphql/repositories/plant-write-graphql/plant-write-graphql.repository.ts';
    expect(await lintIn(FRONTEND, file, 'presentation')).toEqual([]);
  });

  it('rejects a frontend persistence protocol with drivingLayer transport (DDD-22)', async () => {
    expect(await lintIn(INVALID, 'persistence/graphql/entities/plant/plant.entity.ts', 'transport')).toHaveLength(1);
  });

  it('rejects a backend persistence technology with drivingLayer presentation (DDD-22)', async () => {
    expect(await lintIn(VALID, 'persistence/typeorm/entities/plant/plant.entity.ts', 'presentation')).toHaveLength(1);
  });

  it.each([
    ['DDD-21: persistence technology outside the list', 'persistence/mysql/entities/plant/plant.entity.ts'],
    [
      'DDD-9: repository name with the technology before the side',
      'persistence/typeorm/repositories/plant-typeorm-write/plant-typeorm-write.repository.ts',
    ],
    [
      'DDD-9: repository name with another technology',
      'persistence/typeorm/repositories/plant-write-prisma/plant-write-prisma.repository.ts',
    ],
    ['DDD-21: messaging technology outside the list', 'messaging/carrier-pigeon/plant-created/plant-created.publisher.ts'],
    ['DDD-9: cache without its spec', 'cache/redis/plant/plant.cache.ts'],
    ['DDD-21: API provider not in kebab-case', 'apis/GBIF/plant-species-search/plant-species-search.adapter.ts'],
    ['DDD-21: adapters/ renamed to contexts/', 'adapters/plant-qr/plant-qr.adapter.ts'],
  ])('warns on %s', async (_case, file) => {
    expect(await lintIn(INVALID, file)).toHaveLength(1);
  });
});
