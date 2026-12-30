import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const FILES = [
  'domain/events/note-created/note-created.event.ts',
  'domain/events/field-changed/note-created/note-created.event.ts',
];

const lint = async (base: string, code: string, file: string, severity: 'error' | 'warn' = 'error') => {
  const config = ddd({ layout: base === 'src' ? 'library' : 'application', drivingLayer: 'transport', root: ROOT, severity });
  return (await lintText(config, code, `${base}/${file}`, ROOT))
    .filter((message) => message.ruleId === 'project-structure/file-composition')
    .map((message) => message.severity);
};

describe.each(['src/contexts/notes', 'src/shared', 'src'])('name of the domain event class in %s (DDD-36)', (base) => {
  describe.each(FILES)('%s', (file) => {
    it.each([
      "export class NoteCreatedEvent extends DomainEvent<INotePrimitives> {\n  static readonly EVENT_NAME = 'MEMO_ADDED';\n}\n",
      'export abstract class NoteCreatedEvent extends DomainEvent<INotePrimitives> {}\n',
      'export interface INoteCreatedEventProps {\n  data: string;\n}\nexport class NoteCreatedEvent {\n  constructor(props: INoteCreatedEventProps) {}\n}\n',
    ])('accepts %j', async (code) => {
      expect(await lint(base, code, file)).toEqual([]);
    });

    it.each([
      'export class Foo extends DomainEvent<INotePrimitives> {}\n',
      'export class NoteCreated extends DomainEvent<INotePrimitives> {}\n',
      'export abstract class Foo extends DomainEvent<INotePrimitives> {}\n',
      'class Foo {}\nexport { Foo };\n',
    ])('errors on %j', async (code) => {
      expect(await lint(base, code, file)).toEqual([2]);
      expect(await lint(base, code, file, 'warn')).toEqual([1]);
    });

    it('still errors on an exported literal constant (DDD-15)', async () => {
      expect(await lint(base, 'export const MAX = 1;\nexport class NoteCreatedEvent {}\n', file)).toEqual([2]);
    });

    it('does not check its spec', async () => {
      expect(await lint(base, 'export class Foo {}\n', file.replace('.ts', '.spec.ts'))).toEqual([]);
    });
  });
});
