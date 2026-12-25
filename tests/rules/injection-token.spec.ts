import { injectionToken } from '../../src/rules/injection-token.js';
import { ruleTester } from './setup.js';

const TOKEN = 'NOTE_NOTIFIER_PORT_TOKEN';
const filename = '/src/contexts/notes/application/ports/note-notifier/note-notifier.port.ts';
const error = (messageId: 'missing' | 'symbol') => [{ messageId, data: { expected: TOKEN } }];

ruleTester.run('injection-token (DDD-40)', injectionToken, {
  valid: [
    { filename, code: `export const ${TOKEN} = Symbol('${TOKEN}');` },
    { filename, code: `const ${TOKEN}: unique symbol = Symbol("${TOKEN}");\nexport { ${TOKEN} };` },
    { filename, options: [{ required: false }], code: 'export interface INoteNotifierPort {}' },
  ],
  invalid: [
    { filename, code: `const ${TOKEN} = Symbol('${TOKEN}');`, errors: error('missing') },
    { filename, code: `export type ${TOKEN} = symbol;`, errors: error('missing') },
    { filename, code: `export const ${TOKEN} = Symbol('NOTE_NOTIFIER_PORT');`, errors: error('symbol') },
    { filename, code: `export const ${TOKEN} = Symbol();`, errors: error('symbol') },
    { filename, code: `export const ${TOKEN} = '${TOKEN}';`, errors: error('symbol') },
    { filename, code: `export const ${TOKEN} = Symbol.for('${TOKEN}');`, errors: error('symbol') },
    { filename, options: [{ required: false }], code: `export const ${TOKEN} = Symbol('x');`, errors: error('symbol') },
  ],
});
