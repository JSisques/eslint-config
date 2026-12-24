import { valueObjectBrand } from '../../src/rules/value-object-brand.js';
import { ruleTester } from './setup.js';

const noteId = (members: string) => `export class NoteId extends UuidValueObject { ${members} }`;
const missing = [{ messageId: 'missing' as const, data: { name: 'NoteId' } }];
const malformed = [{ messageId: 'malformed' as const, data: { name: 'NoteId' } }];

ruleTester.run('value-object-brand (DDD-34)', valueObjectBrand, {
  valid: [
    noteId('declare protected readonly brand: typeof NoteId;'),
    noteId('protected declare readonly brand: typeof NoteId;'),
    noteId('declare protected readonly brand: typeof NoteId; static generate() { return x; }'),
    'export abstract class SlugValueObject extends StringValueObject {}',
    'export class NoteId {}',
    'class NoteId extends UuidValueObject {}',
    "export { NoteId } from './note-id.vo'; class NoteId extends UuidValueObject {}",
  ],
  invalid: [
    { code: noteId(''), errors: missing },
    { code: 'class NoteId extends UuidValueObject {} export { NoteId };', errors: missing },
    { code: 'export default class NoteId extends UuidValueObject {}', errors: missing },
    { code: 'class NoteId extends UuidValueObject {} export default NoteId;', errors: missing },
    { code: noteId('declare readonly brand: typeof NoteId;'), errors: malformed },
    { code: noteId('declare public readonly brand: typeof NoteId;'), errors: malformed },
    { code: noteId('declare private readonly brand: typeof NoteId;'), errors: malformed },
    { code: noteId('protected readonly brand: typeof NoteId;'), errors: malformed },
    { code: noteId('declare protected brand: typeof NoteId;'), errors: malformed },
    { code: noteId('declare protected static readonly brand: typeof NoteId;'), errors: malformed },
    { code: noteId("declare protected readonly brand: 'NoteId';"), errors: malformed },
    { code: noteId('declare protected readonly brand: typeof UserId;'), errors: malformed },
    { code: noteId('declare protected readonly brand;'), errors: malformed },
    { code: noteId('protected readonly brand: typeof NoteId = NoteId;'), errors: malformed },
    { code: noteId('protected brand(): void {}'), errors: malformed },
  ],
});
