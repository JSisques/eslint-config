import { valueObjectLimits } from '../../src/rules/value-object-limits.js';
import { ruleTester } from './setup.js';

const noteTitle = (options: string, members = 'static readonly MAX_LENGTH = 120;') =>
  `export class NoteTitleValueObject extends StringValueObject { ${members} constructor(value: string) { super(value, ${options}); } }`;
const imported = (name: string, code: string) => `import { ${name} } from './limits.constants'; ${code}`;
const data = { name: 'NoteTitleValueObject' };
const unnamed = [{ messageId: 'unnamed' as const }];
const foreign = [{ messageId: 'foreign' as const, data }];

ruleTester.run('value-object-limits (DDD-15)', valueObjectLimits, {
  valid: [
    noteTitle('{ minLength: 1, maxLength: NoteTitleValueObject.MAX_LENGTH }'),
    noteTitle('{ minLength: 0 }'),
    noteTitle("{ pattern: /^[a-z]+$/, prefix: 'note', trim: true }"),
    `const SLUG_PATTERN = /^[a-z]+$/; ${noteTitle('{ pattern: SLUG_PATTERN }')}`,
    // No constructor, no options, or options that are not an object literal.
    'export class NoteIdValueObject extends UuidValueObject {}',
    'export class NoteIdValueObject extends UuidValueObject { constructor(value: string) { super(value); } }',
    imported('OPTIONS', noteTitle('OPTIONS')),
    // A closed set of values is not a limit.
    imported(
      'NOTE_STATUSES',
      'export class NoteStatusValueObject extends EnumValueObject { constructor(value: string) { super(value, { values: NOTE_STATUSES }); } }',
    ),
    // The version of a UUID is a format, not a limit.
    'export class NoteIdValueObject extends UuidValueObject { constructor(value: string) { super(value, { version: 4 }); } }',
    // Several values: the props are data, not limits.
    'export class SizeValueObject extends ValueObject { constructor(props: ISizeProps) { super(props); } }',
    'export class SizeValueObject extends ValueObject { constructor(props: ISizeProps) { super(props.unit, { width: props.width }); } }',
    'export abstract class ShortTextValueObject extends StringValueObject { constructor(value: string) { super(value, { maxLength: 120 }); } }',
    // Numbers outside the options of `super`.
    noteTitle('{ minLength: 1 }', 'protected validate(): void { check(this.value, { maxLength: 120 }); }'),
  ],
  invalid: [
    { code: noteTitle('{ minLength: 1, maxLength: 120 }'), errors: unnamed },
    { code: noteTitle('{ minLength: 2, maxLength: 120 }'), errors: [...unnamed, ...unnamed] },
    { code: noteTitle('{ max: 10_000 }'), errors: unnamed },
    { code: noteTitle('{ min: -5 }'), errors: unnamed },
    { code: imported('NOTE_TITLE_MAX_LENGTH', noteTitle('{ maxLength: NOTE_TITLE_MAX_LENGTH }')), errors: foreign },
    { code: imported('LIMITS', noteTitle('{ maxLength: LIMITS.title }')), errors: foreign },
    { code: `const MAX_LENGTH = 120; ${noteTitle('{ maxLength: MAX_LENGTH }')}`, errors: foreign },
    { code: imported('NoteNameValueObject', noteTitle('{ maxLength: NoteNameValueObject.MAX_LENGTH }')), errors: foreign },
    { code: noteTitle('{ maxLength: NoteTitleValueObject.MAX_LENGTH }', 'static MAX_LENGTH = 120;'), errors: foreign },
    { code: noteTitle('{ maxLength: NoteTitleValueObject.MAX_LENGTH }', 'readonly MAX_LENGTH = 120;'), errors: foreign },
  ],
});
