import { aggregatePropsOnly } from '../../src/rules/aggregate-props-only.js';
import { ruleTester } from './setup.js';

const aggregate = (code: string, name = 'note') => ({
  filename: `/src/contexts/notes/domain/aggregates/${name}/${name}.aggregate.ts`,
  code,
});
const errors = [{ messageId: 'propsOnly' as const, data: { props: 'INoteProps' } }];

ruleTester.run('aggregate-props-only (DDD-37)', aggregatePropsOnly, {
  valid: [
    aggregate('export interface INoteProps { id: NoteIdValueObject }\nexport class NoteAggregate {}'),
    aggregate('interface INoteProps { id: NoteIdValueObject }'),
    aggregate('export type INoteProps = IBaseProps & { id: NoteIdValueObject };'),
    aggregate('export interface IOrderLineProps { id: OrderLineIdValueObject }', 'order-line'),
    aggregate(
      "export interface INoteProps { title: string; content: string }\nexport class NoteAggregate {\n  update(changes: Partial<Pick<INoteProps, 'title' | 'content'>>): void {}\n}",
    ),
    aggregate("import type { INoteChanges } from './note-changes';"),
  ],
  invalid: [
    { ...aggregate('export interface INoteProps { title: string }\nexport interface INoteChanges { title?: string }'), errors },
    { ...aggregate('interface INoteChanges { title?: string }'), errors },
    { ...aggregate("export type NoteChanges = Partial<Pick<INoteProps, 'title'>>;"), errors },
    { ...aggregate("type NoteKind = 'a' | 'b';"), errors },
    { ...aggregate('export class NoteAggregate {\n  update(): void {\n    type Changes = string;\n  }\n}'), errors },
    {
      ...aggregate('export interface INoteProps { id: string }', 'order-line'),
      errors: [{ messageId: 'propsOnly', data: { props: 'IOrderLineProps' } }],
    },
  ],
});
