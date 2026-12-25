import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const RULE = 'project-structure/file-composition';
const CONSTANTS = 'src/contexts/plants/transport/shared/constants/refresh-token-cookie/refresh-token-cookie.constants.ts';
const VO = 'src/contexts/plants/domain/value-objects/plant-name/plant-name.vo.ts';

const lint = async (file: string, code: string) =>
  (await lintText(ddd({ drivingLayer: 'transport', root: ROOT }), code, file, ROOT)).filter(
    (message) => message.ruleId === RULE,
  );

describe('shared constants live in their own file (DDD-15)', () => {
  it.each([
    ['a literal constant named after the file', CONSTANTS, "export const REFRESH_TOKEN_COOKIE = 'refresh_token';\n"],
    ['an array of literals', CONSTANTS.replaceAll('refresh-token-cookie', 'plant-statuses'), "export const PLANT_STATUSES = ['active', 'archived'] as const;\n"],
    ['a private constant in another file', VO, 'const MAX = 100;\nexport class PlantNameValueObject {\n  static readonly MAX_LENGTH = MAX;\n}\n'],
    ['an exported function in another file', VO, 'export const toSlug = (value: string): string => value;\nexport class PlantNameValueObject {}\n'],
    ['a closed value set with its derived type', CONSTANTS.replaceAll('refresh-token-cookie', 'sort-directions'), "export const SORT_DIRECTIONS = ['asc', 'desc'] as const;\nexport type SortDirection = (typeof SORT_DIRECTIONS)[number];\n"],
    ['an exported call result in another file', 'src/contexts/plants/transport/mcp/schemas/plant-create/plant-create.schema.ts', 'declare const z: { object(value: object): object };\nexport const plantCreateSchema = z.object({});\n'],
  ])('accepts %s', async (_case, file, code) => {
    expect(await lint(file, code)).toEqual([]);
  });

  it.each([
    ['an exported literal constant outside a constants file', VO, "export const MAX_LENGTH = 100;\nexport class PlantNameValueObject {}\n"],
    ['two constants in one constants file', CONSTANTS, "export const REFRESH_TOKEN_COOKIE = 'a';\nexport const OTHER = 'b';\n"],
    ['a constant not named after its file', CONSTANTS, "export const COOKIE = 'refresh_token';\n"],
    ['a call result in a constants file', CONSTANTS, 'declare function build(): string;\nexport const REFRESH_TOKEN_COOKIE = build();\n'],
    ['two types in one constants file', CONSTANTS.replaceAll('refresh-token-cookie', 'sort-directions'), "export const SORT_DIRECTIONS = ['asc', 'desc'] as const;\nexport type SortDirection = (typeof SORT_DIRECTIONS)[number];\nexport type Other = string;\n"],
    ['an interface in a constants file', CONSTANTS, "export const REFRESH_TOKEN_COOKIE = 'a';\nexport interface ICookie {}\n"],
    ['an exported literal constant in src/core', 'src/core/config/app.ts', "export const PORT = 3000;\n"],
  ])('errors on %s', async (_case, file, code) => {
    const messages = await lint(file, code);
    expect(messages.length).toBeGreaterThan(0);
    expect(messages.every((message) => message.severity === 2)).toBe(true);
  });
});
