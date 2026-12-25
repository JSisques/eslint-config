import { commandResultMinimal } from '../../src/rules/command-result-minimal.js';
import { ruleTester } from './setup.js';

const result = (members: string, statement = '') => `${statement}\nexport interface INoteCreateResult { ${members} }`;
const importing = (statement: string) => result('id: string;', statement);
const id = [{ messageId: 'id' as const }];
const plain = [{ messageId: 'plain' as const }];

ruleTester.run('command-result-minimal (DDD-4)', commandResultMinimal, {
  valid: [
    result('id: string;'),
    result("readonly 'id': string;"),
    result('id: string; title: string; createdAt: Date;'),
    result('ids: string[];'),
    'export interface INoteCreateResult extends IBaseResult { title: string; }',
    importing("import type { NoteStatusEnum } from '@/domain/enums/note-status/note-status.enum';"),
    importing("import type { IPage } from '@jsisques/ddd-kit/domain';"),
  ],
  invalid: [
    { code: result('title: string;'), errors: id },
    { code: result(''), errors: id },
    { code: result('noteId: string;'), errors: id },
    { code: importing("import type { NoteViewModel } from '@/domain/view-models/note/note.view-model';"), errors: plain },
    { code: importing("import type { NoteAggregate } from '../note/note.aggregate';"), errors: plain },
    { code: importing("import type { NoteViewModel } from '../note/note.view-model.js';"), errors: plain },
    { code: importing("import type { NoteTitle } from '@/note-title/note-title.vo';"), errors: plain },
    { code: importing("import type { DateValueObject } from '@jsisques/ddd-kit/domain';"), errors: plain },
    {
      code: "import type { NoteViewModel } from './note.view-model';\nexport interface INoteCreateResult extends IBaseResult { note: NoteViewModel; }",
      errors: plain,
    },
  ],
});
