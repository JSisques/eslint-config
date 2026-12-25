import { valueObjectConstructor } from '../../src/rules/value-object-constructor.js';
import { ruleTester } from './setup.js';

const noteTitle = (params: string) => `export class NoteTitleValueObject extends ValueObject { constructor(${params}) { super(); } }`;
const SINGLE = 'export interface INoteTitleProps { value: string }';
const SEVERAL = 'export interface IDimensionsProps { width: number; height: number; depth: number }';

const singleParameter = [{ messageId: 'singleParameter' as const }];
const typedParameter = [{ messageId: 'typedParameter' as const }];
const singleValue = [{ messageId: 'singleValue' as const }];

ruleTester.run('value-object-constructor (DDD-8)', valueObjectConstructor, {
  valid: [
    noteTitle('value: string'),
    noteTitle('value: number'),
    noteTitle('value: boolean'),
    noteTitle('value: bigint'),
    noteTitle('value: Date'),
    noteTitle('value: NoteStatusEnum'),
    noteTitle('value: readonly string[]'),
    noteTitle("value: 'draft' | 'published'"),
    `${SEVERAL} ${noteTitle('props: IDimensionsProps')}`,
    `${SEVERAL} ${noteTitle('props: Readonly<IDimensionsProps>')}`,
    `interface IRangeProps { from: Date; to?: Date } ${noteTitle('props: IRangeProps')}`,
    `import type { INoteTitleProps } from './note-title.interface'; ${noteTitle('props: INoteTitleProps')}`,
    `interface INoteTitleProps extends IBaseProps { value: string } ${noteTitle('props: INoteTitleProps')}`,
    'export class NoteIdValueObject extends UuidValueObject {}',
  ],
  invalid: [
    { code: noteTitle(''), errors: singleParameter },
    { code: noteTitle('width: number, height: number'), errors: singleParameter },
    { code: noteTitle('value'), errors: typedParameter },
    { code: noteTitle('value: any'), errors: typedParameter },
    { code: noteTitle('value: unknown'), errors: typedParameter },
    { code: noteTitle('props: { width: number; height: number }'), errors: typedParameter },
    { code: noteTitle('private readonly value: string'), errors: typedParameter },
    { code: `${SINGLE} ${noteTitle('props: INoteTitleProps')}`, errors: singleValue },
    { code: `${SINGLE} ${noteTitle('props: Readonly<INoteTitleProps>')}`, errors: singleValue },
    { code: `${noteTitle('props: INoteTitleProps')} interface INoteTitleProps { value?: string }`, errors: singleValue },
  ],
});
