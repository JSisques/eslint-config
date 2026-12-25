import { builderFactory } from '../../src/rules/builder-factory.js';
import { ruleTester } from './setup.js';

const TOKEN = "export const NOTE_BUILDER_FACTORY_TOKEN = Symbol('NOTE_BUILDER_FACTORY_TOKEN');";
const TYPE = 'export type INoteBuilderFactory = IBuilderFactory<NoteBuilder>;';
const CREATE = 'create(): NoteBuilder { return new NoteBuilder(); }';
const factory = (body = CREATE) => `export class NoteBuilderFactory implements INoteBuilderFactory { ${body} }`;

const file = (...parts: string[]) => ({
  filename: '/src/contexts/notes/domain/builders/note/note-builder.factory.ts',
  code: parts.join('\n'),
});
const withClass = (body: string) => file(TOKEN, TYPE, factory(body));
const withToken = (token: string) => file(token, TYPE, factory());

const missing = (what: string, name: string) => ({ messageId: 'missing' as const, data: { what, name } });
const missingClass = missing('class', 'NoteBuilderFactory');
const missingType = missing('type or interface', 'INoteBuilderFactory');
const missingToken = missing('constant', 'NOTE_BUILDER_FACTORY_TOKEN');
const token = { messageId: 'token' as const };
const state = { messageId: 'state' as const };
const create = { messageId: 'create' as const, data: { builder: 'NoteBuilder' } };
const extra = { messageId: 'extra' as const };

ruleTester.run('builder-factory (DDD-26)', builderFactory, {
  valid: [
    file("import { NoteBuilder } from './note.builder.js';", TOKEN, TYPE, factory()),
    file(TOKEN, 'export interface INoteBuilderFactory { create(): NoteBuilder; }', factory()),
    file(
      [TOKEN, TYPE, factory()].join('\n').replaceAll('export ', ''),
      'export { NOTE_BUILDER_FACTORY_TOKEN, NoteBuilderFactory };',
      'export type { INoteBuilderFactory };',
    ),
    withClass(`constructor() {} ${CREATE}`),
    {
      filename: '/src/domain/builders/order-line/order-line-builder.factory.ts',
      code: `
        export const ORDER_LINE_BUILDER_FACTORY_TOKEN = Symbol("ORDER_LINE_BUILDER_FACTORY_TOKEN");
        export type IOrderLineBuilderFactory = IBuilderFactory<OrderLineBuilder>;
        export class OrderLineBuilderFactory { create(): OrderLineBuilder { return new OrderLineBuilder(); } }
      `,
    },
  ],
  invalid: [
    {
      // The example of issue #88.
      ...file(
        'export const whatever = Symbol("x");',
        'export type Thing = IBuilderFactory<NoteBuilder>;',
        'export class Foo { private last?: NoteBuilder; create(): NoteBuilder { return (this.last ??= new NoteBuilder()); } }',
      ),
      errors: [missingToken, token, missingType, missingClass, state, create],
    },
    { ...file(TOKEN, TYPE), errors: [missingClass] },
    { ...file(TOKEN, factory()), errors: [missingType] },
    { ...file(TYPE, factory()), errors: [missingToken] },
    { ...file(TOKEN, TYPE, factory().replace('export ', '')), errors: [missingClass] },
    { ...file(TOKEN, TYPE, factory(), 'export const helper = () => 1;'), errors: [extra] },
    { ...file(TOKEN, TYPE, factory(), "export * from './note.builder.js';"), errors: [extra] },
    { ...file(TOKEN, TYPE, factory(), "export { NoteBuilder } from './note.builder.js';"), errors: [extra] },
    { ...file(TOKEN, TYPE, factory(), 'export class Other {}'), errors: [extra] },
    { ...withToken("export const NOTE_BUILDER_FACTORY_TOKEN = Symbol('NOTE_BUILDER_FACTORY');"), errors: [token] },
    { ...withToken('export const NOTE_BUILDER_FACTORY_TOKEN = Symbol();'), errors: [token] },
    { ...withToken('export const NOTE_BUILDER_FACTORY_TOKEN = Symbol(NAME);'), errors: [token] },
    { ...withToken("export const NOTE_BUILDER_FACTORY_TOKEN = 'NOTE_BUILDER_FACTORY_TOKEN';"), errors: [token] },
    { ...withToken("export const NOTE_BUILDER_FACTORY_TOKEN = Symbol.for('NOTE_BUILDER_FACTORY_TOKEN');"), errors: [token] },
    { ...withClass(`private count = 0; ${CREATE}`), errors: [state] },
    { ...withClass(`#last?: NoteBuilder; ${CREATE}`), errors: [state] },
    { ...withClass(`constructor(private readonly clock: IClock) {} ${CREATE}`), errors: [state] },
    { ...withClass(''), errors: [create] },
    { ...withClass('create(): NoteBuilder { return shared; }'), errors: [create] },
    { ...withClass('create(): NoteBuilder { return new OtherBuilder(); }'), errors: [create] },
    { ...withClass('create(): NoteBuilder { return new NoteBuilder(seed); }'), errors: [create] },
    { ...withClass('create(): NoteBuilder { log(); return new NoteBuilder(); }'), errors: [create] },
  ],
});
