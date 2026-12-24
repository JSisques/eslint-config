import { mapperWritesEachField } from '../../src/rules/mapper-writes-each-field.js';
import { ruleTester } from './setup.js';

const mapper = (body: string, returnType = 'NoteRestResponseDto') =>
  `export class NoteRestMapper { toResponse(note: NoteViewModel): ${returnType} { ${body} } }`;

ruleTester.run('mapper-writes-each-field (DDD-20)', mapperWritesEachField, {
  valid: [
    mapper('return { id: note.id, title: note.title };'),
    mapper('return { id: note.id, author: { name: note.author.name } };'),
    mapper('return { items: page.items.map((item) => this.toResponse(item)), total: page.total };'),
    mapper('return { id: note.id, tags: [...note.tags] };'),
    mapper('return { id: note.id } satisfies NoteRestResponseDto;'),
    mapper('return note.deleted ? { id: note.id } : { id: note.id, title: note.title };'),
    mapper('const ids = note.tags.map((tag) => { return tag; }); return { ids };'),
    'export class NoteRestMapper { toResponse = (note: NoteViewModel): NoteRestResponseDto => ({ id: note.id }); }',
    // Other methods are free.
    mapper('return { ...note };', 'NoteFindByCriteriaInput'),
    'export class NoteRestMapper { toInput(dto: Dto) { return dto; } }',
  ],
  invalid: [
    ...[
      'return note;',
      'const response = { id: note.id }; return response;',
      'return this.build(note);',
      'return new NoteRestResponseDto(note);',
      'return note as NoteRestResponseDto;',
      'if (note.deleted) { return note; } return { id: note.id };',
      'return note.deleted ? note : { id: note.id };',
    ].map((body) => ({ code: mapper(body), errors: [{ messageId: 'notLiteral' as const }] })),
    ...[
      'return { ...note };',
      'return { id: note.id, ...rest };',
      'return { ...note } as NoteRestResponseDto;',
      'return { id: note.id, author: { ...note.author } };',
      'return { id: note.id, authors: [{ ...note.author }] };',
    ].map((body) => ({ code: mapper(body), errors: [{ messageId: 'spread' as const }] })),
    { code: mapper('return note;', 'Promise<NoteRestResponseDto>'), errors: [{ messageId: 'notLiteral' }] },
    { code: mapper('return note;', 'NoteGraphqlResponseDto'), errors: [{ messageId: 'notLiteral' }] },
    {
      code: 'export class NoteRestMapper { toResponse = (note: NoteViewModel): NoteRestResponseDto => note; }',
      errors: [{ messageId: 'notLiteral' }],
    },
  ],
});
