# NestJS conventions

Status: draft. Rules for the `@jsisques/eslint-config/nestjs` entry point. They only exist because of NestJS; framework-free rules live in [ddd.md](./ddd.md) (criterion DDD-0).

The entry point is a factory: `nestjs({ severity: 'warn' })` downgrades this package's own rules to warnings (default `'error'`, issue #28); upstream preset severities stay untouched.

## Decisions

### NEST-1. CQRS handlers are wired with `@nestjs/cqrs` or `@jsisques/nestjs-kit/cqrs`

- `{Name}Handler` in `commands/{name}/` is decorated with `@CommandHandler({Name}Command)` and implements `ICommandHandler<{Name}Command>`.
- `{Name}Handler` in `queries/{name}/` is decorated with `@QueryHandler({Name}Query)` and implements `IQueryHandler<{Name}Query, PaginatedResult<{X}ViewModel>>`; the second type argument enforces DDD-5 at the type level.
- With the `IQueryHandler` of `@jsisques/ddd-kit`, which takes the result from the query, the contract is `IQueryHandler<{Name}Query>`. DDD-5 still checks the return type of `execute`.
- Decided 2026-11-28 (was proposal P1).

### NEST-2. No NestJS in `domain`

- `@nestjs/*` imports are forbidden in `domain`.
- This also keeps `@Injectable()` off builders and builder factories (both live in `domain`); the factory is registered in the context module with `{ provide: NOTE_BUILDER_FACTORY_TOKEN, useClass: NoteBuilderFactory }` (DDD-26).
- Consequence: aggregates stop extending `AggregateRoot` from `@nestjs/cqrs`; a framework-free base aggregate comes from a kit (see `../kits/README.md`).
- Decided 2026-11-28 (was proposal P1).

### NEST-3. The routes of a REST controller answer with a response DTO

- In `transport/rest/controllers/`, every method with a route decorator of `@nestjs/common` (`@Get`, `@Post`, `@Put`, `@Patch`, `@Delete`, `@All`...) has a written return type. It is one of these, alone or inside `Promise` or `Observable`:
  - a type whose name ends in `RestResponseDto`, or an array of it;
  - `void`;
  - `StreamableFile`, for files.
- The DTO is built by a mapper (DDD-20). A view model, the result of a command, `any` and `unknown` are errors.
- Without type information the rule reads the annotation, and matches the types by name.
- A method that is not a route is not checked, and neither is `@Sse()`, which answers with events. Resolvers are not checked: each GraphQL field is declared with `@Field`.
- Decided 2026-12-24 (issue #80).

### NEST-4. A module declares its groups as constants

- In every `src/**/*.module.ts` (contexts, `src/core/`, `src/shared/` and `app.module.ts`), `imports`, `controllers`, `providers` and `exports` of `@Module` are arrays that only have spreads of constants. A class, a provider object, a call or a condition inside them is an error. A property that is not needed is left out.

```ts
const COMMAND_HANDLERS = [NoteCreateHandler];

const INFRASTRUCTURE_ENTITIES = [NoteEntity];

const INFRASTRUCTURE_MODULES = [
  MikroOrmModule.forFeature(INFRASTRUCTURE_ENTITIES),
];

const REST_CONTROLLERS = [NoteController];

@Module({
  imports: [...INFRASTRUCTURE_MODULES],
  controllers: [...REST_CONTROLLERS],
  providers: [...COMMAND_HANDLERS],
})
export class NotesModule {}
```

- Each constant is a `const` of the same file, is not exported and is declared with an array. What the array holds is free: conditional spreads, calls such as `forRoot()` and other constants of the file.
- Its name is one of these:

| Group | Names |
|---|---|
| Application | `COMMAND_HANDLERS`, `QUERY_HANDLERS`, `EVENT_HANDLERS`, `APPLICATION_SERVICES` |
| Domain | `DOMAIN_BUILDERS`, `DOMAIN_SERVICES` |
| Infrastructure | `INFRASTRUCTURE_MODULES`, `INFRASTRUCTURE_ENTITIES`, `INFRASTRUCTURE_MAPPERS`, `INFRASTRUCTURE_REPOSITORIES`, `INFRASTRUCTURE_ADAPTERS` |
| Transport | `{PROTOCOL}_CONTROLLERS` (`REST` and `GRPC`), `{PROTOCOL}_PROVIDERS` (every protocol), `MCP_TOOLS` |
| Wiring of the app | `APP_MODULES`, `CORE_MODULES`, `CONTEXT_MODULES`, `CORE_PROVIDERS` |
| Any module | `EXPORTS` |

- `{PROTOCOL}` is a protocol of DDD-21 (`GRAPHQL_PROVIDERS`, `GOOGLE_PUBSUB_PROVIDERS`), so each transport keeps its own constants and can be removed alone.
- Only the constants that `@Module` spreads are checked, not the ones used inside another constant.
- Dynamic modules, which return their metadata from `forRoot()`, are not checked. Neither is metadata that is not written in the decorator, such as `@Module(METADATA)`.
- Decided 2026-12-27 (issue #108).
