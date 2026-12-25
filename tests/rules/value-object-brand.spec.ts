import { valueObjectBrand } from '../../src/rules/value-object-brand.js';
import { ruleTester } from './setup.js';

const noteId = (members: string) => `export class NoteIdValueObject extends UuidValueObject { ${members} }`;
const missing = [{ messageId: 'missing' as const, data: { name: 'NoteIdValueObject' } }];
const malformed = [{ messageId: 'malformed' as const, data: { name: 'NoteIdValueObject' } }];

ruleTester.run('value-object-brand (DDD-34)', valueObjectBrand, {
  valid: [
    noteId('declare protected readonly brand: typeof NoteIdValueObject;'),
    noteId('protected declare readonly brand: typeof NoteIdValueObject;'),
    noteId('declare protected readonly brand: typeof NoteIdValueObject; static generate() { return x; }'),
    'export abstract class SlugValueObject extends StringValueObject {}',
    'export class NoteIdValueObject {}',
    'class NoteIdValueObject extends UuidValueObject {}',
    "export { NoteIdValueObject } from './note-id.vo'; class NoteIdValueObject extends UuidValueObject {}",
  ],
  invalid: [
    { code: noteId(''), errors: missing },
    { code: 'class NoteIdValueObject extends UuidValueObject {} export { NoteIdValueObject };', errors: missing },
    { code: 'export default class NoteIdValueObject extends UuidValueObject {}', errors: missing },
    { code: 'class NoteIdValueObject extends UuidValueObject {} export default NoteIdValueObject;', errors: missing },
    { code: noteId('declare readonly brand: typeof NoteIdValueObject;'), errors: malformed },
    { code: noteId('declare public readonly brand: typeof NoteIdValueObject;'), errors: malformed },
    { code: noteId('declare private readonly brand: typeof NoteIdValueObject;'), errors: malformed },
    { code: noteId('protected readonly brand: typeof NoteIdValueObject;'), errors: malformed },
    { code: noteId('declare protected brand: typeof NoteIdValueObject;'), errors: malformed },
    { code: noteId('declare protected static readonly brand: typeof NoteIdValueObject;'), errors: malformed },
    { code: noteId("declare protected readonly brand: 'NoteIdValueObject';"), errors: malformed },
    { code: noteId('declare protected readonly brand: typeof UserIdValueObject;'), errors: malformed },
    { code: noteId('declare protected readonly brand;'), errors: malformed },
    { code: noteId('protected readonly brand: typeof NoteIdValueObject = NoteIdValueObject;'), errors: malformed },
    { code: noteId('protected brand(): void {}'), errors: malformed },
  ],
});
