import { eventData } from '../../src/rules/event-data.js';
import { ruleTester } from './setup.js';

const event = (members: string) => `export class NoteCreatedEvent extends DomainEvent { ${members} }`;

ruleTester.run('event-data (DDD-36)', eventData, {
  valid: [
    event(''),
    event('static readonly EVENT_NAME = "NOTE_CREATED";'),
    event('static readonly EVENT_NAME = "NOTE_CREATED"; readonly data: INotePrimitives;'),
    event('readonly data: INotePrimitives; constructor(props: INoteCreatedEventProps) { super(); this.data = props.data; }'),
  ],
  invalid: [
    { code: event('readonly note: INotePrimitives;'), errors: [{ messageId: 'name', data: { name: 'note' } }] },
    {
      code: event('readonly data: INotePrimitives; readonly title: string;'),
      errors: [{ messageId: 'name', data: { name: 'title' } }],
    },
    { code: event('readonly note: INote; readonly title: string;'), errors: [{ messageId: 'name' }, { messageId: 'name' }] },
    { code: event('readonly #data: INotePrimitives;'), errors: [{ messageId: 'name', data: { name: '#data' } }] },
    { code: event('data: INotePrimitives;'), errors: [{ messageId: 'declaration' }] },
    { code: event('readonly data = {};'), errors: [{ messageId: 'declaration' }] },
    { code: event('constructor(readonly note: INote) { super(); }'), errors: [{ messageId: 'parameter' }] },
    { code: event('constructor(readonly data: INote) { super(); }'), errors: [{ messageId: 'parameter' }] },
  ],
});
