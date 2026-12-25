import { eventName } from '../../src/rules/event-name.js';
import { ruleTester } from './setup.js';

const event = (members: string) => `export class NoteCreatedEvent extends DomainEvent { ${members} }`;

ruleTester.run('event-name (DDD-36)', eventName, {
  valid: [
    event('static readonly EVENT_NAME = "NOTE_CREATED";'),
    event('static readonly EVENT_NAME = "NOTE_CREATED" as const;'),
    event('static readonly EVENT_NAME = "NOTE_V2_CREATED";'),
    // A renamed class keeps the name its stored events have.
    event('static readonly EVENT_NAME = "MEMO_ADDED";'),
    'export abstract class NoteChangedEvent extends DomainEvent {}',
    'class Helper {}\nexport class NoteCreatedEvent { static readonly EVENT_NAME = "NOTE_CREATED"; }',
  ],
  invalid: [
    { code: event(''), errors: [{ messageId: 'missing' }] },
    { code: 'class NoteCreatedEvent {}\nexport { NoteCreatedEvent };', errors: [{ messageId: 'missing' }] },
    { code: 'export default class extends DomainEvent {}', errors: [{ messageId: 'missing' }] },
    ...[
      'static EVENT_NAME = "NOTE_CREATED";',
      'readonly EVENT_NAME = "NOTE_CREATED";',
      'static readonly EVENT_NAME: string;',
      'static get EVENT_NAME() { return "NOTE_CREATED"; }',
    ].map((member) => ({ code: event(member), errors: [{ messageId: 'declaration' as const }] })),
    ...['NoteCreatedEvent.name', '"note.created"', '"NoteCreated"', '"NOTE__CREATED"', '"NOTE_CREATED_"', '""', '1'].map((value) => ({
      code: event(`static readonly EVENT_NAME = ${value};`),
      errors: [{ messageId: 'value' as const }],
    })),
  ],
});
