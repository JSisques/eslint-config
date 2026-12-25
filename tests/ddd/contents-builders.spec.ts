import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const BUILDER = 'domain/builders/note/note.builder.ts';
const FACTORY = 'domain/builders/note/note-builder.factory.ts';
const RULES = ['project-structure/file-composition', 'jsisques/builder-constructor', 'jsisques/builder-factory'];

const lint = async (base: string, file: string, code: string, severity: 'error' | 'warn' = 'error') => {
  const config = ddd({ layout: base === 'src' ? 'library' : 'application', drivingLayer: 'transport', root: ROOT, severity });
  // folder-structure writes a cache file in the root, which races with the other specs of this fixture.
  const contentsOnly = [...config, { rules: { 'project-structure/folder-structure': 'off' as const } }];
  return (await lintText(contentsOnly, code, `${base}/${file}`, ROOT))
    .filter(({ ruleId }) => ruleId === null || RULES.includes(ruleId))
    .map((message) => [message.ruleId, message.severity]);
};

describe.each(['src/contexts/notes', 'src/shared', 'src'])('builders in %s (DDD-26)', (base) => {
  it.each([
    'export class NoteBuilder extends Builder<NoteAggregate> {}\n',
    'export interface INoteDefaults {\n  a: string;\n}\nexport class NoteBuilder {}\n',
  ])('accepts the builder %j', async (code) => {
    expect(await lint(base, BUILDER, code)).toEqual([]);
  });

  it.each([
    ['another class name', 'export class NoteMaker extends Builder<NoteAggregate> {}\n', RULES[0]],
    ['an exported literal constant (DDD-15)', 'export const MAX = 1;\nexport class NoteBuilder {}\n', RULES[0]],
    ['constructor parameters', 'export class NoteBuilder {\n  constructor(seed: string) {}\n}\n', RULES[1]],
  ])('errors on a builder with %s', async (_case, code, rule) => {
    expect(await lint(base, BUILDER, code)).toEqual([[rule, 2]]);
    expect(await lint(base, BUILDER, code, 'warn')).toEqual([[rule, 1]]);
  });

  it('checks the factory', async () => {
    const code =
      "export const NOTE_BUILDER_FACTORY_TOKEN = Symbol('NOTE_BUILDER_FACTORY_TOKEN');\n" +
      'export type INoteBuilderFactory = IBuilderFactory<NoteBuilder>;\n' +
      'export class NoteBuilderFactory implements INoteBuilderFactory {\n  create(): NoteBuilder {\n    return new NoteBuilder();\n  }\n}\n';
    const stateful = code.replace('  create()', '  private last?: NoteBuilder;\n  create()');
    expect(await lint(base, FACTORY, code)).toEqual([]);
    expect(await lint(base, FACTORY, stateful)).toEqual([[RULES[2], 2]]);
    expect(await lint(base, FACTORY, stateful, 'warn')).toEqual([[RULES[2], 1]]);
  });
});
