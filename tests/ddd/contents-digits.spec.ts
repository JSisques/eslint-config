import { fileURLToPath } from 'node:url';

import type { ESLint, Linter } from 'eslint';
import { projectStructurePlugin } from 'eslint-plugin-project-structure';
import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));

const lint = async (file: string, code: string) => {
  const config = ddd({ layout: 'library', drivingLayer: ['transport', 'presentation'], api: ['graphql'], root: ROOT });
  // folder-structure writes a cache file in the root, which races with the other specs of this fixture.
  const contentsOnly = [...config, { rules: { 'project-structure/folder-structure': 'off' as const } }];
  return (await lintText(contentsOnly, code, `src/${file}`, ROOT))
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
    ['domain/constants/plan-3d/plan-3d.constants.ts', 'const PLAN_3D = 1', 'const PLAN_3_D = 1'],
    ['domain/constants/s3-bucket/s3-bucket.constants.ts', 'const S3_BUCKET = 1', 'const S_3_BUCKET = 1'],
    ['domain/constants/ratio-16-9/ratio-16-9.constants.ts', 'const RATIO_16_9 = 1', 'const RATIO_169 = 1'],
    [
      'infrastructure/api/graphql/queries/plan-3d-find/plan-3d-find.graphql-query.ts',
      'const PLAN_3D_FIND_QUERY = gql()',
      'const PLAN_3_D_FIND_QUERY = gql()',
    ],
  ])('%s exports %s', async (file, valid, invalid) => {
    expect(await lint(file, `export ${valid};\n`)).toEqual([]);
    expect(await lint(file, `export ${invalid};\n`)).toHaveLength(1);
  });

  it('reads the filePattern and the filenamePartsToRemove of another config as they are written', async () => {
    ddd({ drivingLayer: 'transport', root: ROOT }); // Patches the plugin.
    const filesRules = [
      {
        filePattern: 'src/user-2.ts',
        rules: [{ selector: 'class', scope: 'fileExport', format: '{FileName}', filenamePartsToRemove: '-2' }],
      },
    ];
    const config: Linter.Config[] = [
      {
        files: ['src/**/*.ts'],
        plugins: { 'project-structure': projectStructurePlugin as unknown as ESLint.Plugin },
        rules: { 'project-structure/file-composition': ['error', { projectRoot: ROOT, filesRules }] },
      },
    ];
    expect(await lintText(config, 'export class User {}\n', 'src/user-2.ts', ROOT)).toEqual([]);
    expect(await lintText(config, 'export class Other {}\n', 'src/user-2.ts', ROOT)).toHaveLength(1);
  });
});
