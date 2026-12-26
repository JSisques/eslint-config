import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';

import { ESLint, type Linter } from 'eslint';
import { projectStructurePlugin } from 'eslint-plugin-project-structure';
import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { contexts } from '../../src/react.js';

/** Messages of the plugin, structure and contents, for a project with only these files. */
const lintProject = async (
  files: Record<string, string>,
  base = 'src/contexts/plans',
  config: (root: string) => Linter.Config[] = (root) => ddd({ drivingLayer: 'transport', root }),
) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'ddd-digits-')));
  try {
    for (const [file, code] of Object.entries(files)) {
      const path = join(root, base, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, code);
    }
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: config(root), cwd: root });
    return (await eslint.lintFiles(['src']))
      .flatMap(({ messages }) => messages)
      .filter(({ ruleId }) => ruleId === null || ruleId.startsWith('project-structure/'))
      .map(({ message }) => message);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

const EMPTY = 'export {};\n';

describe('folders whose name has digits', () => {
  it.each([
    ['plan-3d', 'Plan3d'],
    ['plan3d', 'Plan3d'],
    ['s3-bucket', 'S3Bucket'],
    ['ratio-16-9', 'Ratio169'],
    ['plan-3-d', 'Plan3D'],
  ])('accepts complete artifact folders of %s', async (name, pascal) => {
    expect(
      await lintProject({
        [`domain/builders/${name}/${name}.builder.ts`]: `export class ${pascal}Builder {}\n`,
        [`domain/builders/${name}/${name}-builder.factory.ts`]: EMPTY,
        [`domain/builders/${name}/${name}.builder.spec.ts`]: EMPTY,
        [`domain/aggregates/${name}/${name}.aggregate.ts`]: `export class ${pascal}Aggregate {}\n`,
        [`domain/aggregates/${name}/${name}.aggregate.spec.ts`]: EMPTY,
        [`application/commands/${name}-create/${name}-create.command.ts`]: `export class ${pascal}CreateCommand {}\n`,
        [`application/commands/${name}-create/${name}-create.input.ts`]: EMPTY,
        [`application/commands/${name}-create/${name}-create.result.ts`]: EMPTY,
        [`application/commands/${name}-create/${name}-create.handler.ts`]: `export class ${pascal}CreateHandler {}\n`,
        [`application/commands/${name}-create/${name}-create.handler.spec.ts`]: EMPTY,
      }),
    ).toEqual([]);
  });

  it('still requires every file of the folder', async () => {
    const messages = await lintProject({
      'domain/builders/plan-3d/plan-3d.builder.ts': 'export class Plan3dBuilder {}\n',
      'domain/builders/plan-3d/plan-3d.builder.spec.ts': EMPTY,
      'application/ports/plan-3d/plan-3d.port.ts': EMPTY,
      'domain/aggregates/plan-3d/plan-3d.aggregate.ts': 'export class Plan3dAggregate {}\n',
    });
    expect(messages.join('\n')).toContain('/plan-3d-builder.factory.ts');
    expect(messages.join('\n')).toContain('/plan-3d.aggregate.spec.ts');
  });

  it('still rejects a file that is not named after its folder', async () => {
    const messages = await lintProject({ 'domain/enums/plan-3d/plan-3d.enum.ts': EMPTY, 'domain/enums/plan-3d/plan-4d.enum.ts': EMPTY });
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain('plan-4d.enum.ts');
  });

  it('names the right folder when one with digits is nested in an artifact folder', async () => {
    const messages = await lintProject({ 'domain/enums/plan/plan.enum.ts': EMPTY, 'domain/enums/plan/step-2/x.ts': EMPTY });
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("Folder 'step-2' is invalid");
  });

  it.each([
    ['absolute', (root: string) => ({ projectRoot: root, structureRoot: 'src' })],
    // Without it, the plugin starts at the folder that holds `node_modules`, not at the ESLint `cwd`.
    ['default', (root: string) => ({ structureRoot: relative(process.cwd(), join(root, 'src')) })],
  ])('checks each folder against its own name in another config with the %s project root', async (_case, roots) => {
    const structure = [
      {
        name: '{kebab-case}',
        enforceExistence: '{node-name}.ts',
        children: [
          { name: '{folder-name}.ts' },
          { name: '{kebab-case}', enforceExistence: '{node-name}.ts', children: [{ name: '{folder-name}.ts' }] },
        ],
      },
    ];
    const config = (root: string): Linter.Config[] => {
      ddd({ drivingLayer: 'transport', root }); // Patches the plugin.
      return [
        {
          files: ['src/**/*.ts'],
          plugins: { 'project-structure': projectStructurePlugin as unknown as ESLint.Plugin },
          rules: { 'project-structure/folder-structure': ['error', { ...roots(root), structure }] },
        },
      ];
    };
    const files = {
      'user-profile/user-profile.ts': EMPTY,
      'user-profile/step-2/step-2.ts': EMPTY,
      'plan-3d/plan-3d.ts': EMPTY,
      'plan-3d/steps/steps.ts': EMPTY,
    };
    expect(await lintProject(files, 'src', config)).toEqual([]);
  });
});

describe('folders of a frontend whose name has digits', () => {
  const lintContexts = (files: Record<string, string>) =>
    lintProject(files, 'src/contexts/plans', (root) => contexts({ root }));

  it.each(['plan-3d', 's3-bucket', 'ratio-16-9'])('accepts and requires the files of %s', async (name) => {
    const complete = {
      [`hooks/use-${name}/use-${name}.hook.ts`]: EMPTY,
      [`hooks/use-${name}/use-${name}.hook.spec.ts`]: EMPTY,
      [`api/rest/${name}/${name}.rest.ts`]: EMPTY,
      [`api/rest/${name}/${name}.rest.spec.ts`]: EMPTY,
    };
    expect(await lintContexts(complete)).toEqual([]);
    const messages = await lintContexts({ [`hooks/use-${name}/use-${name}.hook.ts`]: EMPTY });
    expect(messages.join('\n')).toContain(`/use-${name}.hook.spec.ts`);
  });
});
