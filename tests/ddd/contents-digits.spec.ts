import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));

const lint = async (file: string, code: string) => {
  const config = ddd({ drivingLayer: ['transport', 'presentation'], api: ['graphql'], root: ROOT });
  // folder-structure writes a cache file in the root, which races with the other specs of this fixture.
  const contentsOnly = [...config, { rules: { 'project-structure/folder-structure': 'off' as const } }];
  return (await lintText(contentsOnly, code, `src/contexts/plans/${file}`, ROOT))
    .filter(({ ruleId }) => ruleId === null || ruleId === 'project-structure/file-composition')
    .map(({ message }) => message);
};

describe('names with a part that starts with a digit', () => {
  it.each([
    ['domain/aggregates/plan-3d/plan-3d.aggregate.ts', 'class Plan3dAggregate {}'],
    ['domain/builders/plan-3d/plan-3d.builder.ts', 'class Plan3dBuilder {}'],
    ['domain/value-objects/plan-3d/plan-3d.vo.ts', 'class Plan3dValueObject {}'],
    ['domain/value-objects/ratio-16-9/ratio-16-9.vo.ts', 'class Ratio169ValueObject {}'],
    ['application/commands/plan-3d-create/plan-3d-create.command.ts', 'class Plan3dCreateCommand {}'],
    ['application/commands/plan-3d-create/plan-3d-create.input.ts', 'interface IPlan3dCreateInput {}'],
    ['application/commands/plan-3d-create/plan-3d-create.handler.ts', 'class Plan3dCreateHandler {}'],
    ['transport/rest/dtos/plan-3d-rest-response/plan-3d-rest.response.dto.ts', 'class Plan3dRestResponseDto {}'],
    ['transport/rest/dtos/plan-3d-rest-request/plan-3d-rest.request.dto.ts', 'const plan3dRestRequestSchema = object({})'],
    ['infrastructure/api/graphql/responses/plan-3d/plan-3d.graphql-response.ts', 'interface IPlan3dGraphqlResponse {}'],
  ])('%s exports %s', async (file, declaration) => {
    expect(await lint(file, `export ${declaration}\n`)).toEqual([]);
    expect(await lint(file, `export ${declaration.replace(/plan3d|ratio169/i, 'Other')}\n`)).toHaveLength(1);
  });

  it.each([
    ['domain/constants/plan-3d/plan-3d.constants.ts', 'PLAN_3_D'],
    ['domain/constants/ratio-16-9/ratio-16-9.constants.ts', 'RATIO_16_9'],
  ])('keeps the name of the constant of %s', async (file, name) => {
    expect(await lint(file, `export const ${name} = 1;\n`)).toEqual([]);
  });
});
