import { aggregateBuiltByBuilder } from '../../src/rules/aggregate-built-by-builder.js';
import { ruleTester } from './setup.js';

const AGGREGATE = '@/contexts/notes/domain/aggregates/note/note.aggregate';
const AGGREGATE_FILE = 'src/contexts/notes/domain/aggregates/note/note.aggregate.ts';
const errors = [{ messageId: 'useBuilder' as const }];

ruleTester.run('aggregate-built-by-builder (DDD-26)', aggregateBuiltByBuilder, {
  valid: [
    `import type { Note } from '${AGGREGATE}'; const save = (note: Note): Note => note;`,
    `import { Note } from '${AGGREGATE}'; expect(found).toBeInstanceOf(Note);`,
    `import { Note } from '${AGGREGATE}'; new Map<string, Note>(); new Service(Note);`,
    `import { Note } from '${AGGREGATE}'; const f = (Note: Ctor) => new Note();`,
    "import { NoteIdValueObject } from '@/contexts/notes/domain/value-objects/note-id/note-id.vo'; new NoteIdValueObject(props);",
    'class Note { copy() { return new Note(); } clone() { return new this(); } }',
    {
      filename: AGGREGATE_FILE,
      code: 'export class Note { create() { this.record(new NoteCreatedEvent({})); } }',
    },
  ],
  invalid: [
    { code: `import { Note } from '${AGGREGATE}'; new Note({});`, errors },
    { code: `import { Note } from '${AGGREGATE}.js'; new Note({});`, errors },
    { code: `import { Note } from '${AGGREGATE}.ts'; new Note({});`, errors },
    { code: "import { Note } from './note.aggregate'; new Note({});", errors },
    { code: "import { Note } from '../aggregates/note/note.aggregate.js'; new Note({});", errors },
    { code: `import { Note as N } from '${AGGREGATE}'; class A { run() { return new N({}); } }`, errors },
    { code: `import Note from '${AGGREGATE}'; new Note({});`, errors },
    {
      filename: AGGREGATE_FILE,
      code: 'export class Note { copy() { return new Note({}); } }',
      errors,
    },
    {
      filename: AGGREGATE_FILE,
      code: 'export class Note { static create() { return new this({}); } }',
      errors,
    },
    {
      filename: AGGREGATE_FILE,
      code: 'export class Note {} export const make = () => new Note();',
      errors,
    },
  ],
});
