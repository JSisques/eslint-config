import { TRANSPORT_PROTOCOLS } from '../../src/ddd/lists.js';
import { moduleConstants } from '../../src/rules/module-constants.js';
import { ruleTester } from './setup.js';

const PROPERTIES = ['imports', 'controllers', 'providers', 'exports'];

const NAMES = [
  'COMMAND_HANDLERS',
  'QUERY_HANDLERS',
  'EVENT_HANDLERS',
  'APPLICATION_SERVICES',
  'DOMAIN_BUILDERS',
  'DOMAIN_SERVICES',
  'INFRASTRUCTURE_MODULES',
  'INFRASTRUCTURE_ENTITIES',
  'INFRASTRUCTURE_MAPPERS',
  'INFRASTRUCTURE_REPOSITORIES',
  'INFRASTRUCTURE_ADAPTERS',
  'REST_CONTROLLERS',
  'GRPC_CONTROLLERS',
  ...TRANSPORT_PROTOCOLS.map((protocol) => `${protocol.toUpperCase().replaceAll('-', '_')}_PROVIDERS`),
  'MCP_TOOLS',
  'APP_MODULES',
  'CORE_MODULES',
  'CONTEXT_MODULES',
  'CORE_PROVIDERS',
  'EXPORTS',
];

const nestModule = (metadata: string, before = '') =>
  `import { Global, Module } from '@nestjs/common';
${before}
@Module(${metadata})
export class NotesModule {}`;

const withConstant = (name: string, declaration = `const ${name} = [Note];`) =>
  nestModule(`{ providers: [...${name}] }`, declaration);

ruleTester.run('module-constants (NEST-4)', moduleConstants, {
  valid: [
    // The example of the decision.
    nestModule(
      `{
  imports: [...INFRASTRUCTURE_MODULES],
  controllers: [...REST_CONTROLLERS],
  providers: [...COMMAND_HANDLERS],
}`,
      `const COMMAND_HANDLERS = [NoteCreateHandler];
const INFRASTRUCTURE_ENTITIES = [NoteEntity];
const INFRASTRUCTURE_MODULES = [MikroOrmModule.forFeature(INFRASTRUCTURE_ENTITIES)];
const REST_CONTROLLERS = [NoteController];`,
    ),
    ...NAMES.map((name) => withConstant(name)),
    // What a constant holds is free.
    withConstant(
      'CORE_PROVIDERS',
      `const CORE_MODULES = [ConfigModule.forRoot()];
const CORE_PROVIDERS = [...(isTest ? [] : [Metrics]), ...CORE_MODULES, { provide: NOTE_TOKEN, useClass: Note }];`,
    ),
    withConstant('CORE_PROVIDERS', 'const CORE_PROVIDERS: Provider[] = [Note];'),
    withConstant('CORE_PROVIDERS', 'const CORE_PROVIDERS = [Note] as const;'),
    nestModule('{}'),
    nestModule(''),
    nestModule('{ providers: [] }'),
    "import { Global, Module } from '@nestjs/common';\n@Global()\n@Module({})\nexport class CoreModule {}",
    // A dynamic module returns its metadata.
    `import { Module } from '@nestjs/common';
@Module({})
export class CoreModule {
  static forRoot() { return { module: CoreModule, imports: [ConfigModule.forRoot()], providers: [Note] }; }
}`,
    // Not the decorator of NestJS.
    "import { Module } from './module.decorator';\n@Module({ providers: [Note] })\nexport class NotesModule {}",
  ],
  invalid: [
    ...PROPERTIES.flatMap((property) =>
      ['Note', '{ provide: NOTE_TOKEN, useClass: Note }', 'NoteModule.forRoot()', '...(isTest ? [] : [Note])', '...[Note]'].map(
        (element) => ({
          code: nestModule(`{ ${property}: [${element}] }`),
          errors: [{ messageId: 'inline' as const, data: { property } }],
        }),
      ),
    ),
    ...PROPERTIES.map((property) => ({
      code: nestModule(`{ ${property}: EXPORTS }`, 'const EXPORTS = [Note];'),
      errors: [{ messageId: 'notSpreads' as const, data: { property } }],
    })),
    {
      code: "import { Module as NestModule } from '@nestjs/common';\n@NestModule({ providers: [Note] })\nexport class NotesModule {}",
      errors: [{ messageId: 'inline' }],
    },
    // Every element is checked.
    {
      code: nestModule('{ providers: [...COMMAND_HANDLERS, Note, Other] }', 'const COMMAND_HANDLERS = [Handler];'),
      errors: [{ messageId: 'inline' }, { messageId: 'inline' }],
    },
    ...["import { COMMAND_HANDLERS } from './handlers';", 'let COMMAND_HANDLERS = [Note];', ''].map((declaration) => ({
      code: withConstant('COMMAND_HANDLERS', declaration),
      errors: [{ messageId: 'notDeclared' as const, data: { name: 'COMMAND_HANDLERS' } }],
    })),
    ...[
      'export const COMMAND_HANDLERS = [Note];',
      'const COMMAND_HANDLERS = [Note];\nexport { COMMAND_HANDLERS };',
      'const COMMAND_HANDLERS = [Note];\nexport { COMMAND_HANDLERS as handlers };',
      'const COMMAND_HANDLERS = [Note];\nexport default COMMAND_HANDLERS;',
    ].map((declaration) => ({
      code: withConstant('COMMAND_HANDLERS', declaration),
      errors: [{ messageId: 'exported' as const, data: { name: 'COMMAND_HANDLERS' } }],
    })),
    ...['const COMMAND_HANDLERS = handlers();', 'const { COMMAND_HANDLERS } = { COMMAND_HANDLERS: [Note] };'].map((declaration) => ({
      code: withConstant('COMMAND_HANDLERS', declaration),
      errors: [{ messageId: 'notArray' as const, data: { name: 'COMMAND_HANDLERS' } }],
    })),
    ...['TRANSPORT_REST_CONTROLLERS', 'GRAPHQL_CONTROLLERS', 'HTTP_PROVIDERS', 'commandHandlers'].map((name) => ({
      code: withConstant(name),
      errors: [{ messageId: 'unknownName' as const, data: { name, names: NAMES.join(', ') } }],
    })),
  ],
});
