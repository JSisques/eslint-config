import { commandValueObjects } from '../../src/rules/command-value-objects.js';
import { ruleTester } from './setup.js';

const IMPORTS = `import type { ICreateNoteInput } from './create-note.input';
import { NoteTitleValueObject } from '@/contexts/notes/domain/value-objects/note-title/note-title.vo';
import { NoteStatusEnum } from '@/contexts/notes/domain/enums/note-status/note-status.enum';
import type { IAuthor } from '@contexts/notes/domain/interfaces/author/author.interface';
import { DateValueObject } from '@jsisques/ddd-kit/domain';
`;
const command = (fields: string) => `${IMPORTS}export class CreateNoteCommand extends Command<ICreateNoteResult> { ${fields} }`;
const field = (type: string) => command(`readonly title: ${type};`);
const imported = (statement: string, type: string) =>
  `${statement}\nexport class CreateNoteCommand { readonly title: ${type}; }`;
const plain = [{ messageId: 'plain' as const, data: { name: 'title' } }];

ruleTester.run('command-value-objects (DDD-35)', commandValueObjects, {
  valid: [
    command(''),
    command('constructor(input: ICreateNoteInput) { super(); }'),
    command('readonly title?: NoteTitleValueObject;'),
    ...[
      'NoteTitleValueObject',
      'DateValueObject',
      'NoteTitleValueObject | null',
      'NoteTitleValueObject | undefined',
      'NoteTitleValueObject | DateValueObject',
      'NoteTitleValueObject[]',
      'readonly NoteTitleValueObject[]',
      'Array<NoteTitleValueObject>',
      'ReadonlyArray<NoteTitleValueObject>',
      'readonly (NoteTitleValueObject | null)[] | undefined',
    ].map(field),
    imported("import type { NoteTitleValueObject } from '@/domain/value-objects/note-title/note-title.vo';", 'NoteTitleValueObject'),
    imported("import { type NoteTitleValueObject } from '../note-title/note-title.vo';", 'NoteTitleValueObject'),
    imported("import { NoteTitleValueObject } from '../note-title/note-title.vo.js';", 'NoteTitleValueObject'),
    imported("import { NoteTitleValueObject } from '../note-title/note-title.vo.ts';", 'NoteTitleValueObject'),
    imported("import { NoteTitleValueObject as Title } from '@/note-title/note-title.vo';", 'Title'),
    imported("import * as kit from '@jsisques/ddd-kit/domain';", 'kit.DateValueObject'),
    imported("import { ListingId } from 'shared-kernel';", 'ListingId'),
    imported("import { ListingId } from '@acme/shared.kernel/dist/index.js';", 'ListingId'),
  ],
  invalid: [
    ...[
      'string',
      'number',
      'boolean',
      'bigint',
      'Date',
      'any',
      'unknown',
      'object',
      'null',
      'Record<string, NoteTitleValueObject>',
      "'draft' | 'published'",
      '{ width: number }',
      'NoteStatusEnum',
      'IAuthor',
      'NoteTitleValueObject | string',
      'NoteTitleValueObject | string | null',
      'keyof NoteTitleValueObject',
      'string[]',
      'readonly string[]',
      'Array<string>',
      'ReadonlyArray<string>',
      '(NoteTitleValueObject | string)[]',
      'NoteStatusEnum[]',
    ].map((type) => ({ code: field(type), errors: plain })),
    { code: command('readonly title?: string;'), errors: plain },
    { code: command("readonly title = 'x';"), errors: plain },
    { code: command('readonly title;'), errors: plain },
    { code: command('constructor(readonly title: ICreateNoteInput) { super(); }'), errors: plain },
    { code: imported("import type { Title } from './title';", 'Title'), errors: plain },
    { code: imported("import type { URL } from 'node:url';", 'URL'), errors: plain },
    {
      code: `${IMPORTS}export class CreateNoteCommand {
  readonly title: string;
  readonly author: NoteTitleValueObject;
  readonly pinned: boolean;
}`,
      errors: [
        { messageId: 'plain', data: { name: 'title' }, line: 7 },
        { messageId: 'plain', data: { name: 'pinned' }, line: 9 },
      ],
    },
  ],
});
