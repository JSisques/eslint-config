import { fileURLToPath } from 'node:url';

import type { ESLint } from 'eslint';
import { projectStructurePlugin } from 'eslint-plugin-project-structure';
import { describe, expect, it } from 'vitest';

import { ddd, type IDddOptions } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const LIBRARY = fileURLToPath(new URL('../fixtures/ddd/library/', import.meta.url));
const APPLICATION = fileURLToPath(new URL('../fixtures/ddd/imports/layers/', import.meta.url));
const RULE = 'project-structure/independent-modules';
const NOT_FOUND = /Cannot find module/;

const LIBRARY_OPTIONS: IDddOptions = { layout: 'library', drivingLayer: ['transport', 'presentation'], root: LIBRARY };

async function lint(options: IDddOptions, filePath: string, code: string) {
  const messages = await lintText(ddd(options), code, filePath, options.root);
  return messages.filter((message) => message.ruleId === RULE);
}

describe('NodeNext relative imports with emitted extensions', () => {
  const application = 'src/application/ports/clock/clock.port.ts';
  const domain = 'src/domain/enums/locale/locale.enum.ts';
  const toDomain = '../../../domain/enums/locale/locale.enum.js';

  it.each([
    ['an import declaration', `import { value } from '${toDomain}';\nexport const copy = value;\n`],
    ['a type-only import', `import type { Value } from '${toDomain}';\nexport type Copy = Value;\n`],
    ['an export all', `export * from '${toDomain}';\n`],
    ['a named re-export', `export { value } from '${toDomain}';\n`],
    ['a dynamic import', `export const load = () => import('${toDomain}');\n`],
  ])('resolves a .js specifier to its .ts source in %s', async (_case, code) => {
    expect(await lint(LIBRARY_OPTIONS, application, code)).toEqual([]);
  });

  it('still reports a forbidden layer import written with .js', async () => {
    const code = `import { value } from '../../../application/ports/clock/clock.port.js';\nexport const copy = value;\n`;
    const messages = await lint(LIBRARY_OPTIONS, domain, code);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toMatch(/DDD-14/);
  });

  it('resolves a .mjs specifier to its .mts source', async () => {
    const code = `import { value } from '../../../domain/enums/locale/locale-module.enum.mjs';\nexport const copy = value;\n`;
    expect(await lint(LIBRARY_OPTIONS, application, code)).toEqual([]);
  });

  it('resolves a .js specifier in require()', async () => {
    const code = `const { value } = require('${toDomain}');\nexport const copy = value;\n`;
    expect(await lint(LIBRARY_OPTIONS, application, code)).toEqual([]);
  });

  it('still reports a forbidden named re-export written with .js', async () => {
    const code = `export { value } from '../../../application/ports/clock/clock.port.js';\n`;
    const messages = await lint(LIBRARY_OPTIONS, domain, code);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toMatch(/DDD-14/);
  });

  it('keeps the package plugin object, so registering projectStructurePlugin too still works', async () => {
    const extra = { files: ['**/*.ts'], plugins: { 'project-structure': projectStructurePlugin as unknown as ESLint.Plugin } };
    const code = `import { value } from '${toDomain}';\nexport const copy = value;\n`;
    const messages = await lintText([...ddd(LIBRARY_OPTIONS), extra], code, application, LIBRARY);
    expect(messages.filter((message) => message.ruleId === RULE)).toEqual([]);
  });

  it('still reports a .js specifier with no source file', async () => {
    const code = `import { value } from '../../../domain/enums/locale/missing.js';\nexport const copy = value;\n`;
    const messages = await lint(LIBRARY_OPTIONS, application, code);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toMatch(NOT_FOUND);
  });

  it('keeps extensionless relative imports working', async () => {
    const code = `import { value } from '../../../domain/enums/locale/locale.enum';\nexport const copy = value;\n`;
    expect(await lint(LIBRARY_OPTIONS, application, code)).toEqual([]);
  });

  it('resolves .js specifiers in the application layout too', async () => {
    const from = 'src/contexts/plants/application/ports/plant-notifier/plant-notifier.port.ts';
    const code = `import { value } from '../../../domain/aggregates/plant/plant.aggregate.js';\nexport const copy = value;\n`;
    expect(await lint({ drivingLayer: 'transport', root: APPLICATION }, from, code)).toEqual([]);
  });
});
