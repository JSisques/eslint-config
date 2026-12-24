import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const FILE = 'domain/aggregates/note/note.aggregate.ts';

const lint = async (base: string, code: string, severity: 'error' | 'warn' = 'error') => {
  const config = ddd({ layout: base === 'src' ? 'library' : 'application', drivingLayer: 'transport', root: ROOT, severity });
  return (await lintText(config, code, `${base}/${FILE}`, ROOT))
    .filter((message) => message.ruleId === 'project-structure/file-composition')
    .map((message) => message.severity);
};

describe.each(['src/contexts/notes', 'src/shared', 'src'])('name of the aggregate class in %s (DDD-37)', (base) => {
  it.each([
    'export class NoteAggregate {}\n',
    'export abstract class NoteAggregate {}\n',
    'class NoteAggregate {}\nexport { NoteAggregate };\n',
    'export default class NoteAggregate {}\n',
    'export interface INoteProps {\n  id: string;\n}\nexport class NoteAggregate {}\n',
    "const MAX = 1;\nclass Helper {}\nexport type NoteKind = 'a';\nexport const toNote = () => 1;\nexport class NoteAggregate {\n  rename(): void {\n    const a = String(1);\n  }\n}\n",
  ])('accepts %j', async (code) => {
    expect(await lint(base, code)).toEqual([]);
  });

  it.each([
    'export class Note {}\n',
    'export class OtherAggregate {}\n',
    'class Note {}\nexport { Note };\n',
    'export default class Note {}\n',
  ])('errors on %j', async (code) => {
    expect(await lint(base, code)).toEqual([2]);
    expect(await lint(base, code, 'warn')).toEqual([1]);
  });

  it('still errors on an exported literal constant (DDD-15)', async () => {
    expect(await lint(base, 'export const MAX = 1;\nexport class NoteAggregate {}\n')).toEqual([2]);
  });
});
