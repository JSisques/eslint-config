import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const FILE = 'domain/value-objects/note-title/note-title.vo.ts';

const lint = async (base: string, code: string, severity: 'error' | 'warn' = 'error', file = FILE) => {
  const config = ddd({ layout: base === 'src' ? 'library' : 'application', drivingLayer: 'transport', root: ROOT, severity });
  return (await lintText(config, code, `${base}/${file}`, ROOT))
    .filter((message) => message.ruleId === 'project-structure/file-composition')
    .map((message) => message.severity);
};

describe.each(['src/contexts/notes', 'src/shared', 'src'])('name of the value object class in %s (DDD-39)', (base) => {
  it.each([
    'export class NoteTitleValueObject extends StringValueObject {}\n',
    'export abstract class NoteTitleValueObject extends StringValueObject {}\n',
    'class NoteTitleValueObject {}\nexport { NoteTitleValueObject };\n',
    'export interface INoteTitleProps {\n  text: string;\n  locale: string;\n}\nexport class NoteTitleValueObject {\n  constructor(props: INoteTitleProps) {}\n}\n',
    "const MAX = 1;\nclass Helper {}\nexport type NoteTitleKind = 'a';\nexport const toTitle = () => 1;\nexport class NoteTitleValueObject {\n  trim(): void {\n    const a = String(1);\n  }\n}\n",
  ])('accepts %j', async (code) => {
    expect(await lint(base, code)).toEqual([]);
  });

  it.each([
    'export class NoteTitle extends StringValueObject {}\n',
    'export class TitleValueObject extends StringValueObject {}\n',
    'export abstract class NoteTitle extends StringValueObject {}\n',
    'class NoteTitle {}\nexport { NoteTitle };\n',
    'export default class NoteTitle {}\n',
  ])('errors on %j', async (code) => {
    expect(await lint(base, code)).toEqual([2]);
    expect(await lint(base, code, 'warn')).toEqual([1]);
  });

  it('still errors on an exported literal constant (DDD-15)', async () => {
    expect(await lint(base, 'export const MAX = 1;\nexport class NoteTitleValueObject {}\n')).toEqual([2]);
  });

  it.each([FILE.replace('.ts', '.spec.ts'), 'domain/services/note-title/note-title.vo.ts'])(
    'does not check %s',
    async (file) => {
      expect(await lint(base, 'export class NoteTitle {}\n', 'error', file)).toEqual([]);
    },
  );
});
