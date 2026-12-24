import { integrationEventContract } from '../../src/rules/integration-event-contract.js';
import { ruleTester } from './setup.js';

const file = (name: string) => `/src/contexts/notes/application/integration-events/${name}/${name}.integration-event.ts`;
const contract = (fields: string) => `export const noteCreatedContract = { ${fields} };`;
const valid = (name: string, fields: string) => ({ filename: file(name), code: contract(fields) });
const invalid = (name: string, fields: string, ...messageIds: Reported[]) => ({
  ...valid(name, fields),
  errors: messageIds.map((messageId) => ({ messageId })),
});

type Reported = 'file' | 'contract' | 'missing' | 'extra' | 'version' | 'name' | 'fileVersion';

const PAYLOAD = 'payload: z.object({})';

ruleTester.run('integration-event-contract (DDD-38)', integrationEventContract, {
  valid: [
    valid('note-created', `name: 'note.created', version: 1, ${PAYLOAD}`),
    valid('note-created', `'name': 'note.created', 'version': 1, 'payload': z.object({})`),
    valid('note-created', `name: 'note.created' as const, version: 1 as const, ${PAYLOAD}`),
    valid('order-line-added', `name: 'order-line.added', version: 1, ${PAYLOAD}`),
    valid('note-created-v2', `name: 'note.created', version: 2, ${PAYLOAD}`),
    valid('note-created-v12', `name: 'note.created', version: 12, ${PAYLOAD}`),
    {
      filename: file('note-created'),
      code: `export const c = { name: 'note.created', version: 1, ${PAYLOAD} } as const satisfies IEventContract;`,
    },
    {
      filename: file('note-created'),
      code: `export const c = defineContract({ name: 'note.created', version: 1, ${PAYLOAD} });`,
    },
  ],
  invalid: [
    invalid('note-created', `version: 1, ${PAYLOAD}`, 'missing'),
    invalid('note-created', `name: 'note.created', ${PAYLOAD}`, 'missing'),
    invalid('note-created', "name: 'note.created', version: 1", 'missing'),
    invalid('note-created', `name: 'note.created', version: 1, ${PAYLOAD}, topic: 'notes'`, 'extra'),
    invalid('note-created', `name: 'note.created', version: 1, ${PAYLOAD}, ...base`, 'extra'),
    invalid('note-created', `name: 'note.created', version: 1, ${PAYLOAD}, [key]: 1`, 'extra'),
    invalid('note-created', `name: 'note.created', version: 0, ${PAYLOAD}`, 'version'),
    invalid('note-created', `name: 'note.created', version: -1, ${PAYLOAD}`, 'version'),
    invalid('note-created', `name: 'note.created', version: 1.5, ${PAYLOAD}`, 'version'),
    invalid('note-created', `name: 'note.created', version: '1', ${PAYLOAD}`, 'version'),
    invalid('note-created', `name: 'note.created', version: VERSION, ${PAYLOAD}`, 'version'),
    invalid('note-created', `name: 'note.updated', version: 1, ${PAYLOAD}`, 'name'),
    invalid('note-created', `name: NAME, version: 1, ${PAYLOAD}`, 'name'),
    invalid('note-created-v2', `name: 'note.created.v2', version: 2, ${PAYLOAD}`, 'name'),
    invalid('note-created-v2', `name: 'note.created', version: 1, ${PAYLOAD}`, 'fileVersion'),
    invalid('note-created', `name: 'note.created', version: 2, ${PAYLOAD}`, 'fileVersion'),
    {
      filename: file('note-created-v2').replace('/note-created-v2/', '/note-created-v3/'),
      code: contract(`name: 'note.created', version: 2, ${PAYLOAD}`),
      errors: [{ messageId: 'file', data: { folder: 'note-created-v3' } }],
    },
    { filename: file('note-created'), code: 'export const c = buildContract();', errors: [{ messageId: 'contract' }] },
    { filename: file('note-created'), code: 'export type NoteCreatedPayload = string;', errors: [{ messageId: 'contract' }] },
  ],
});
