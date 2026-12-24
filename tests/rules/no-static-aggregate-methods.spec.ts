import { noStaticAggregateMethods } from '../../src/rules/no-static-aggregate-methods.js';
import { ruleTester } from './setup.js';

const errors = [{ messageId: 'noStatic' as const }];

ruleTester.run('no-static-aggregate-methods (DDD-33)', noStaticAggregateMethods, {
  valid: [
    'class Note { create(): void {} }',
    'class Note { create = (): void => {}; }',
    'class Note { get title() { return this._title; } }',
    'class Note { static readonly MAX_TAGS = 10; }',
  ],
  invalid: [
    { code: 'class Note { static create(props: INoteProps): Note { return x; } }', errors },
    { code: 'class Note { static create = (props: INoteProps): Note => x; }', errors },
    { code: 'class Note { static create = function () { return x; }; }', errors },
    { code: 'class Note { static get empty() { return x; } }', errors },
    { code: 'class Note { static set empty(value: Note) {} }', errors },
  ],
});
