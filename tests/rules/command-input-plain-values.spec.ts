import { commandInputPlainValues } from '../../src/rules/command-input-plain-values.js';
import { ruleTester } from './setup.js';

const input = (statement: string, type: string) => `${statement}\nexport interface ICreateNoteInput { title: ${type}; }`;
const errors = [{ messageId: 'valueObject' as const }];

ruleTester.run('command-input-plain-values (DDD-35)', commandInputPlainValues, {
  valid: [
    input('', 'string'),
    input("import type { NoteStatusEnum } from '@/domain/enums/note-status/note-status.enum';", 'NoteStatusEnum'),
    input("import type { IPage } from '@jsisques/ddd-kit/domain';", 'IPage'),
  ],
  invalid: [
    { code: input("import { NoteTitle } from '@/note-title/note-title.vo';", 'NoteTitle'), errors },
    { code: input("import type { NoteTitle } from '../note-title/note-title.vo.js';", 'NoteTitle'), errors },
    { code: input("import type { DateValueObject } from '@jsisques/ddd-kit/domain';", 'DateValueObject'), errors },
    { code: input("import type { DateValueObject as Day } from '@jsisques/ddd-kit/domain';", 'Day'), errors },
  ],
});
