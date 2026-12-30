import { eventData } from '../../src/rules/event-data.js';
import { ruleTester } from './setup.js';

const event = (members: string) => `export class NoteUpdatedEvent extends DomainEvent<INotePrimitives> { ${members} }`;
const NAME = 'static readonly EVENT_NAME = "NOTE_UPDATED";';

ruleTester.run('event-data (DDD-36)', eventData, {
  valid: [
    event(NAME),
    `export class NoteArchivedEvent extends DomainEvent<undefined> { ${NAME} }`,
    'export abstract class NoteChangedEvent<TData> extends DomainEvent<TData> {}',
    `export class NoteUpdatedEvent extends NoteChangedEvent { ${NAME} }`,
  ],
  invalid: [
    ...['constructor() { super(); }', 'constructor(props: INoteUpdatedEventProps) { super(props); }'].map((member) => ({
      code: event(member),
      errors: [{ messageId: 'constructor' as const }],
    })),
    { code: event('constructor(readonly note: INote) { super(); }'), errors: [{ messageId: 'constructor' }] },
    { code: event('readonly data: INotePrimitives;'), errors: [{ messageId: 'property', data: { name: 'data' } }] },
    { code: event('declare readonly data: INotePrimitives;'), errors: [{ messageId: 'property', data: { name: 'data' } }] },
    { code: event('readonly #note = {};'), errors: [{ messageId: 'property', data: { name: '#note' } }] },
    {
      code: event('readonly note: INote; readonly title: string;'),
      errors: [
        { messageId: 'property', data: { name: 'note' } },
        { messageId: 'property', data: { name: 'title' } },
      ],
    },
    {
      code: 'export abstract class NoteChangedEvent extends DomainEvent<unknown> { abstract readonly note: INote; }',
      errors: [{ messageId: 'property', data: { name: 'note' } }],
    },
    { code: `export class NoteUpdatedEvent extends DomainEvent { ${NAME} }`, errors: [{ messageId: 'type' }] },
    { code: 'export abstract class NoteChangedEvent extends DomainEvent {}', errors: [{ messageId: 'type' }] },
  ],
});
