import { aggregateTypeFromClass } from '../../src/rules/aggregate-type-from-class.js';
import { ruleTester } from './setup.js';

const inAggregate = (property: string) => `import { OtherAggregate } from './other.aggregate';
export class NoteAggregate extends AggregateRoot {
  create(): void { this.record(new NoteCreatedEvent({ ${property}, data: this.toPrimitives() })); }
}`;
const inEvent = (property: string) => `export class NoteCreatedEvent extends DomainEvent {
  constructor(props: INoteCreatedEventProps) { super(generateEventMetadata({ ${property} })); }
}`;
const aggregate = [{ from: 'class' }] as const;
const event = [{ from: 'props' }] as const;

ruleTester.run('aggregate-type-from-class (DDD-36)', aggregateTypeFromClass, {
  valid: [
    { code: inAggregate('aggregateType: NoteAggregate.name'), options: aggregate },
    { code: inAggregate('aggregateId: "x"'), options: aggregate },
    { code: 'class NoteAggregate { a = { aggregateType: NoteAggregate.name }; }\nexport { NoteAggregate };', options: aggregate },
    // Reading the property of an event is not giving it a value.
    { code: 'export class NoteAggregate { apply({ aggregateType }: E): void {} }', options: aggregate },
    { code: inEvent('aggregateType: props.aggregateType'), options: event },
    { code: 'export interface INoteCreatedEventProps { aggregateType: string; }', options: event },
  ],
  invalid: [
    ...[
      'aggregateType: "Note"',
      '"aggregateType": "Note"',
      'aggregateType: `Note`',
      'aggregateType: OtherAggregate.name',
      'aggregateType: this.constructor.name',
      'aggregateType: AGGREGATE_TYPE',
      'aggregateType: NoteAggregate',
      'aggregateType: NoteAggregate.TYPE',
      'aggregateType',
    ].map((property) => ({
      code: inAggregate(property),
      options: aggregate,
      errors: [{ messageId: 'fromClass' as const, data: { name: 'NoteAggregate' } }],
    })),
    ...['aggregateType: "Note"', 'aggregateType: NoteAggregate.name', 'aggregateType: props.data.type', 'aggregateType'].map(
      (property) => ({ code: inEvent(property), options: event, errors: [{ messageId: 'fromProps' as const }] }),
    ),
  ],
});
