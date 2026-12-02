import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/shared/', import.meta.url));
const RULE = 'project-structure/folder-structure';

const lint = async (file: string) =>
  (await lintText(ddd({ drivingLayer: 'transport', root: ROOT }), 'export {};\n', file, ROOT)).filter(
    (message) => message.ruleId === RULE,
  );

describe('src/shared is layered like a context (DDD-24)', () => {
  it.each([
    'src/shared/domain/value-objects/tenant-id/tenant-id.vo.ts',
    'src/shared/transport/shared/guards/jwt-auth/jwt-auth.guard.ts',
    'src/core/logging/logger.ts',
  ])('accepts %s', async (file) => {
    expect(await lint(file)).toEqual([]);
  });

  it.each([
    ['a folder that is not a layer', 'src/shared/utils/slug.ts'],
    ['a loose file', 'src/shared/shared.module.ts'],
    ['adapters to contexts (shared never imports contexts)', 'src/shared/infrastructure/contexts/plants/tenant-plant/tenant-plant.adapter.ts'],
  ])('warns on %s', async (_case, file) => {
    expect(await lint(file)).toHaveLength(1);
  });
});
