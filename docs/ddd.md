# DDD conventions

Status: draft. Baseline taken from `sisques-labs/gardenia-api` (`src/contexts/plants`, `.claude/skills/architecture/SKILL.md`, reviewed 2026-11-28). Every item is pending review until marked as decided.

DDD is only for backends and libraries. A frontend application is organised by contexts without layers: [contexts.md](./contexts.md) (issue #102).

## Baseline observed in gardenia-api

### Bounded context layout

```
src/contexts/{context}/
├── domain/
│   ├── aggregates/        {name}.aggregate.ts
│   ├── builders/          {name}.builder.ts
│   ├── enums/             {name}.enum.ts
│   ├── events/            {name}-{past-verb}/{name}-{past-verb}.event.ts
│   │   ├── field-changed/ {name}-{field}-changed/{name}-{field}-changed.event.ts
│   │   └── interfaces/    {name}-event-data.interface.ts
│   ├── exceptions/        {reason}.exception.ts
│   ├── interfaces/        {name}.interface.ts
│   ├── primitives/        {name}.primitives.ts
│   ├── repositories/
│   │   ├── read/          {name}-read.repository.ts
│   │   └── write/         {name}-write.repository.ts
│   ├── value-objects/     {name}/{name}.value-object.ts
│   └── view-models/       {name}.view-model.ts
├── application/
│   ├── commands/          {verb}-{name}/{verb}-{name}.command.ts + .handler.ts + .handler.spec.ts
│   ├── queries/           {name}-find-by-{x}/{...}.query.ts + .handler.ts + .handler.spec.ts
│   ├── ports/             {name}.port.ts, {name}.input.ts
│   ├── constants/
│   └── services/
│       ├── read/          {action}/{action}.service.ts
│       └── write/         {action}/{action}.service.ts
├── infrastructure/
│   ├── adapters/          {name}.adapter.ts
│   └── persistence/typeorm/
│       ├── entities/      {name}.entity.ts
│       ├── mappers/       {name}-typeorm.mapper.ts
│       └── repositories/  {name}-typeorm-{read|write}.repository.ts
├── transport/
│   ├── exceptions/        {context}-exception.filter.ts
│   ├── graphql/           dtos, enums, mappers, registries, resolvers
│   ├── mcp/               schemas, tools
│   └── rest/              controllers, dtos, mappers
└── {context}.module.ts
```

Outside contexts: `src/core/`, `src/shared/`, `src/support/`, `src/database/`.

### Rules already stated in the architecture skill

1. Constructor is hydration only; domain events are emitted from named methods.
2. Transport dispatches through `CommandBus` / `QueryBus`, never services.
3. Repository interfaces live in `domain`; `domain` never imports from `infrastructure`.
4. No `*.module.spec.ts`.
5. Unit specs are co-located and must not import `@nestjs/testing`.
6. New context modules are registered in `CONTEXT_MODULES`.
7. Mandatory typed Criteria pattern for every `findByCriteria`.

### Inconsistencies found (must be resolved before writing rules)

- Value objects: the skill allows `{name}.vo.ts` **or** `{name}.value-object.ts`; the code uses `.value-object.ts`.
- GraphQL DTOs: the skill says `{name}.input.ts`; the code uses `{name}-{action}.request.dto.ts` and `{name}.response.dto.ts`.
- REST DTOs follow a different pattern (`create-plant.dto.ts`, `plant-rest-response.dto.ts`) from GraphQL DTOs.
- Some folders nest one folder per artifact (`value-objects/`, `events/`, `services/`) and others are flat (`aggregates/`, `builders/`, `view-models/`).
- Not every value object has a spec.

## Open points

- Closed 2026-12-02: artifact folders other than commands (DDD-6), queries (DDD-6b) and builders (DDD-26) hold their main file plus a spec when DDD-9 requires one; any other file is an error.
- React-specific conventions: [react.md](./react.md) and [nextjs.md](./nextjs.md).
- `eslint-plugin-project-structure` spike done (see [rules.md](./rules.md)). Only the type-only view model import (DDD-25) needs a custom rule.

## Decisions

### DDD-0. Split criterion between `ddd` and framework entry points

- If a rule still makes sense with no framework, it belongs to `ddd`; if it only exists because of a framework, it belongs to that framework's entry point (for example [nestjs.md](./nestjs.md)).
- Decided 2026-11-28 (was proposal P1).

### DDD-17. Shape of commands, queries and handlers

- `{name}.command.ts` / `{name}.query.ts` export one class `{Name}Command` / `{Name}Query` holding data only: no methods besides the constructor. The fields of a command are value objects (DDD-35).
- The constructor of a command may declare local variables, with any name, because it converts the input (DDD-35). The one of a query may not: it converts nothing.
- `{name}.handler.ts` exports one class `{Name}Handler` with an `execute` method.
- The methods of a handler may declare local variables, with any name. At file level there is only the class: no second class and no constant.
- Required files: DDD-6 (commands) and DDD-6b (queries). Imports: DDD-14.
- Decided 2026-11-28 (was proposal P1). Revised 2026-12-30 (issue #111): local variables in the constructor of a command.

### DDD-1. Value object suffix is `.vo.ts`

- Pattern: `{name}.vo.ts` (for example `plant-name.vo.ts`).
- `.value-object.ts` is not allowed.
- The class of the file is `{Name}ValueObject` (DDD-39).
- Decided 2026-11-28. Resolves the value object inconsistency above.

### DDD-2. One folder per artifact, everywhere

- Every artifact lives in its own folder named after it: `{kind-folder}/{name}/{name}.{kind}.ts`.
- Applies to every kind, including those that are flat today (`aggregates/`, `builders/`, `view-models/`, `exceptions/`, ...).
- Example: `domain/aggregates/plant/plant.aggregate.ts`.
- Decided 2026-11-28. Resolves the flat vs nested inconsistency above.

### DDD-3. Grouping folders come from a closed list per kind

| Kind folder | Allowed groups | Required | Example |
|---|---|---|---|
| `repositories/` | None | — | `repositories/plant-read/plant-read.repository.ts` |
| `services/` | `read/`, `write/` | Yes | `services/write/assert-plant-exists/assert-plant-exists.service.ts` |
| `events/` | `field-changed/` | No | `events/field-changed/plant-name-changed/plant-name-changed.event.ts` |
| Any other kind | None | — | — |

- Any other intermediate folder is an error, so every path has exactly one valid interpretation.
- `read/` and `write/` in `services/` make the CQRS split visible, which a later import rule can rely on.
- Repositories have no `read/` / `write/` group: the side is already in the name (`plant-read.repository.ts`, `plant-write.repository.ts`), which keeps file search unambiguous. Revised 2026-11-28 (the group was required in the first version).
- The list may grow. Adding a group loosens the rule, so it ships as `feat:` (minor) and breaks no consumer.
- Decided 2026-11-28.

### DDD-4. Commands return a minimal result

- `commands/{name}/{name}.result.ts` exports an interface `I{Name}Result` (for example `IPlantCreateResult`).
- It contains at least the `id` of the affected aggregate (generated by the backend on create unless the client sent one). A command that affects many aggregates returns `ids` instead.
- It never returns the full aggregate or view model: callers read state through a query (CQRS).
- Its values are plain, like those of the input (DDD-35): it imports no aggregate, view model or value object.
- An interface that extends another one may inherit its `id`. The lint reads one file, so it does not check the `id` there.
- Belongs to `ddd`: a plain type with no framework dependency.
- Decided 2026-11-28. Revised 2026-12-25 (issue #91): `ids`, and no value objects.

### DDD-5. Every query returns `PaginatedResult<ViewModel>`, with no `.result.ts`

- `queries/{name}/` has no `{name}.result.ts`.
- Every query handler returns `PaginatedResult<{X}ViewModel>`, including single-item queries such as `plant-find-by-id`.
- A query never returns a bare view model or an array (`PlantViewModel[]`).
- Revised 2026-11-28: replaces the earlier "single-item query returns `PlantViewModel` directly".
- No match is a valid answer, not an error: the handler returns an empty `PaginatedResult` (`items: []`, `total: 0`) and never throws a not-found exception.
- Not-found exceptions (for example `PlantNotFoundException`) belong to the write side only: a command needs the aggregate to exist before changing data, so a missing aggregate is an error there (thrown through `services/write/assert-{x}-exists`).
- Read-side assert services are forbidden: no `services/read/assert-*` (gardenia-api's `assert-plant-view-model-exists` would be removed). Other read services (`enrich-*`, builders) stay allowed.
- `PaginatedResult<T>` today comes from `@sisques-labs/nestjs-kit`; it will move to a kit (see `../kits/README.md`).
- The rule identifies `PaginatedResult` by type name, not by import source, so `ddd` does not depend on where the type lives. Accepted trade-off: any type named `PaginatedResult` passes.
- Decided 2026-11-28.

### DDD-6. Required files in a command folder

`commands/{name}/` must contain all of:

- `{name}.command.ts`
- `{name}.input.ts`
- `{name}.handler.ts`
- `{name}.result.ts`
- `{name}.handler.spec.ts`

A missing file is an error. Tests are mandatory, not optional.

- `{name}.command.ts`, `{name}.input.ts` and `{name}.result.ts` need no spec: they hold data only. The constructor of the command also converts the input to value objects (DDD-35), but it has no branches: the rules of each value object are tested in its own spec, and the conversion in the spec of the handler.
- `{name}.input.ts` exports only one interface or type, `I{Name}Input` (for example `IPlantCreateInput`), the props of the command constructor (DDD-8). It has no `Command` suffix: the folder already says it is a command.
- `{name}.command.ts` exports only one class; the input never lives inside it.
- Decided 2026-11-28.

### DDD-6b. Required files in a query folder

`queries/{name}/` must contain all of:

- `{name}.query.ts` — one class `{Name}Query`, data only, constructor receives `I{Name}Input`.
- `{name}.input.ts` — one interface or type `I{Name}Input`, as in a command.
- `{name}.handler.ts` — one class `{Name}Handler`, returns `PaginatedResult<...>` (DDD-5).
- `{name}.handler.spec.ts`

- No `{name}.result.ts` (DDD-5). A missing file is an error.
- Decided 2026-11-28.

### DDD-7. A spec is required where there is logic

- Principle: a file needs a co-located `{file}.spec.ts` when it contains logic; data-only definitions (interfaces, types, data-only classes) do not.
- Detection is by kind folder, not by inspecting the code: see DDD-9.
- Decided 2026-11-28.

### DDD-8. Constructors receive a single props object

- Every constructor takes exactly one parameter: an object typed by an interface (`props.id`, `props.name`), never positional parameters.
- Rationale: named access is more readable and order-independent.
- Exception: a value object that holds a single value takes it directly, without a props interface. With one value there is no order, and the class name already says what the value is.

  | Values | Constructor | Example |
  |---|---|---|
  | One | the value | `new NoteTitleValueObject('Hello')` |
  | Several | a props interface | `new DimensionsValueObject({ width: 1, height: 2, depth: 3 })` |

- A props interface with exactly one member is an error in a value object, so both forms never live together. An imported interface, or one that extends another, cannot be counted by reading the file and is not reported.
- The exception is only for value objects. Aggregates, events, exceptions, view models, commands and queries keep the props object even with a single property: they gain properties over time, and a positional parameter would break every caller.
- Every command has an input, an interface or a type (DDD-6), for its constructor props. The `I` prefix applies (from the initial summary: input interfaces are prefixed with `I`).
- Dependency-injection constructors are exempt: classes whose constructor receives collaborators (handlers, services, adapters, ...) keep one parameter per dependency.
- Which kinds use props and which use injection is fixed per kind in DDD-9, so the rule never guesses.
- Command input: `commands/{name}/{name}.input.ts`, see DDD-6.
- Decided 2026-11-28; revised for issue #69 (value objects of a single value).

### DDD-9. Per-kind table

Spec requirement (DDD-7) and constructor style (DDD-8) are fixed per kind folder, so the rule reads the path instead of guessing from the code.

| Layer | Kind | Spec required | Constructor |
|---|---|---|---|
| domain | aggregate | Yes | props |
| domain | builder | Yes | none |
| domain | builder factory | No | none |
| domain | enum | No | — |
| domain | event | No | props |
| domain | exception | No | props |
| domain | interface | No | — |
| domain | primitives | No | — |
| domain | repository (interface) | No | — |
| domain | vo | Yes | the value, or props when it holds several (DDD-8) |
| domain | view-model | Yes | props |
| application | command | No | props |
| application | command handler | Yes | injection |
| application | result | No | — |
| application | query | No | props |
| application | query handler | Yes | injection |
| application | port | No | — |
| application | service | Yes | injection |
| application | constants | No | — |
| application | integration event (DDD-38) | No | — |

Infrastructure and transport kinds (revised 2026-11-28 against DDD-16, DDD-20, DDD-21; reviewed and decided the same day):

| Layer | Location | Kind | Suffix | Spec | Constructor |
|---|---|---|---|---|---|
| infrastructure | `contexts/{target}/` | context adapter | `.adapter.ts` | Yes | injection |
| infrastructure | `apis/{provider}/` | API adapter | `.adapter.ts` | Yes | injection |
| infrastructure | `persistence/{technology}/` | entity | `.entity.ts` | No | — |
| infrastructure | `persistence/{technology}/` | mapper | `.mapper.ts` | Yes | injection |
| infrastructure | `persistence/{technology}/` | repository | `{entity}-{read\|write}-{technology}.repository.ts` | Yes | injection |
| infrastructure | `messaging/{technology}/` | publisher | `.publisher.ts` | Yes | injection |
| infrastructure | `cache/{technology}/` | cache | `.cache.ts` | Yes | injection |
| infrastructure | `storage/{technology}/` | storage | `.storage.ts` | Yes | injection |
| infrastructure | `mail/{technology}/` | mailer | `.mailer.ts` | Yes | injection |
| driving | `rest/` | controller | `.controller.ts` | Yes | injection |
| driving | `grpc/` | controller | `{name}-grpc.controller.ts` | Yes | injection |
| driving | `graphql/` | resolver | `.resolver.ts` | Yes | injection |
| driving | `graphql/` | enum registration | `.graphql-enum.ts` | No | — |
| driving | `graphql/` | registry | `.registry.ts` | Yes | — |
| driving | `rest/`, `graphql/`, `grpc/` | DTO | `.request.dto.ts`, `.response.dto.ts` (DDD-20) | No | — |
| driving | any protocol | mapper | `.mapper.ts` | Yes | injection |
| driving | `mcp/` | tool | `.tool.ts` | Yes | injection |
| driving | `trpc/` | router | `.router.ts` | Yes | injection |
| driving | `mcp/`, `trpc/` | schema | `.schema.ts` | No | — |
| driving | `mcp/`, `trpc/` | DTO | `.response.dto.ts` only (DDD-20) | No | — |
| driving | messaging protocols | consumer | `.consumer.ts` | Yes | injection |
| driving | `cron/` | job | `.job.ts` | Yes | injection |
| driving | `cli/` | CLI command | `.cli.ts` | Yes | injection |
| driving | `shared/` | guard | `.guard.ts` | Yes | injection |
| driving | `shared/` | decorator | `.decorator.ts` | Yes | — |
| driving | `shared/` | strategy | `.strategy.ts` | Yes | injection |
| driving | `shared/` | exception filter | `.exception-filter.ts` | Yes | injection |
| driving | `shared/` | constants | `.constants.ts` (DDD-15) | No | — |

"driving" is `transport`. The kinds of a frontend are in [contexts.md](./contexts.md).

Naming decisions:

- One suffix means one kind across the whole project.
- Persistence repository implementation: `plant-write-typeorm.repository.ts`, distinct from the domain interface `plant-write.repository.ts` (DDD-3). Technology goes last, same order as DTOs (`plant-create-graphql.request.dto.ts`). Replaces gardenia-api's `plant-typeorm-write.repository.ts`. Decided 2026-11-28.
- gRPC controller: `note-grpc.controller.ts`, with `NoteGrpcController`. In NestJS the class that answers gRPC calls is a controller, and a context with REST already has `NoteController` in the same module. Rejected: `handlers/`, which are already those of commands, queries and events. Decided for issue #105.
- CLI command suffix: `.cli.ts` (for example `transport/cli/plants-import/plants-import.cli.ts`). `.command.ts` is reserved for application commands: one suffix means one kind, so searching `.command.ts` only finds application commands. Decided 2026-11-28.

Technology and protocol folders: see DDD-21.

### DDD-21. Technology and protocol folders come from closed lists

Initial lists (expanded 2026-11-28 on request):

| Folder | Allowed values |
|---|---|
| `infrastructure/persistence/{technology}/` | `typeorm`, `prisma`, `mikro-orm`, `drizzle`, `kysely`, `knex`, `sequelize`, `mongoose` |
| `infrastructure/messaging/{technology}/` (publishers) | `kafka`, `rabbitmq`, `nats`, `sqs`, `sns`, `google-pubsub`, `azure-service-bus`, `eventbridge`, `bullmq`, `redis-streams` |
| `infrastructure/cache/{technology}/` | `redis`, `memcached`, `in-memory` |
| `infrastructure/storage/{technology}/` | `s3`, `gcs`, `azure-blob`, `local` |
| `infrastructure/mail/{technology}/` | `smtp`, `ses`, `sendgrid`, `resend` |
| `transport/{protocol}/` | `rest`, `graphql`, `grpc`, `mcp`, `trpc`, `websocket`, `sse`, `cli`, `cron`, plus every messaging value above (consumers) |

- `messaging`, `cache`, `storage` and `mail` are infrastructure categories for external technologies; each has a `{technology}/` level.
- gardenia-api's `infrastructure/adapters/` is a different thing: adapters to another bounded context of the same application (for example `plant-qr.adapter.ts` calling the `qr` context). It has no technology level.
- Renamed: `adapters/` becomes `infrastructure/contexts/{target-context}/`, because in hexagonal terms everything in `infrastructure` is an adapter. Example: `infrastructure/contexts/qr/plant-qr/plant-qr.adapter.ts`.
- Third-party APIs: `infrastructure/apis/{provider}/{name}/{name}.adapter.ts` (for example `apis/gbif/plant-species-search/`). The application starts the call, so it is infrastructure (DDD-16). `{provider}` is a free value, since providers are unbounded; the rule only checks it is kebab-case.
- `{target-context}` is not a closed list: the rule checks that `src/contexts/{target-context}/` exists, and that it is not the context the file lives in (a context never adapts to itself).
- `cron` is inbound: a scheduler triggers the system, so it is transport (DDD-16).
- Any other value is an error. Adding a value loosens the rule (`feat:`, minor), like DDD-3.
- `transport/shared/` is a reserved value for pieces used by several protocols (for example `JwtAuthGuard`, used by `rest` controllers and `graphql` resolvers).
- Only these kinds are allowed under `transport/shared/`: guards, decorators, strategies, constants, exception filters. Protocol-specific kinds (controllers, resolvers, routers, mappers, DTOs, schemas, tools, consumers) are an error there, so `shared/` cannot become a catch-all. Example: `PlantRestMapper` lives in `transport/rest/`.
- Replaces the `transport/http/` path used in early examples (DDD-15, DDD-16).
- Decided 2026-11-28.

Notes:

- Builder: gardenia-api's builder has a singleton problem. The target design is the one used in the house-radar project. Reviewed 2026-11-28, see DDD-26.
- View model: used as a read projection that may compute derived data, hence spec required.

### DDD-10. Where derived read data is computed

- Look at the inputs of the derived value:
  - All inputs are stored state that only changes through a command (for example `displayName` from `name` and `speciesName`): compute it when the projection is built and store it.
  - Any input lives outside stored state, such as the current time (for example `needsWatering` from `lastWateredAt` and `wateringIntervalDays`): compute it on read, inside the view model.
- Reason: a stored value only refreshes when a command rebuilds the projection; a time-dependent value would go stale silently.
- Decided 2026-11-28.

### DDD-11. Domain never reads the clock

- In `domain`, `Date.now()` and `new Date()` with no arguments are forbidden. The current time is passed in explicitly (for example `viewModel.needsWatering(now)`).
- `new Date(value)` with an argument stays allowed: it parses a value, it does not read the clock.
- Reason: specs stay deterministic without relying on Jest fake timers, which no lint rule can verify.
- Decided 2026-11-28.

### DDD-13. Every interface name starts with `I`

- Applies to all interfaces, not only inputs (`IPlantCreateInput`, `IPlantCreateResult`, ...).
- Enforced with `@typescript-eslint/naming-convention` (configuration only, no custom rule).
- Belongs to the base entry point, not to `ddd`: it is a TypeScript naming convention, unrelated to DDD concepts. It therefore applies to every project, including React (`IButtonProps`).
- Object-shaped `type` aliases are forbidden; use an `interface` instead (`@typescript-eslint/consistent-type-definitions` set to `interface`, auto-fixable).
- Other `type` aliases (unions, primitive aliases, derived types) stay allowed and take no prefix:
  - `type PlantEvent = IPlantCreated | IPlantDeleted;`
  - `type Status = 'active' | 'archived';`
  - `type ReadonlyPlant = Readonly<IPlant>;`
- Exception: a repository, a port or a builder factory is a contract that is injected, so it keeps the `I` also when it is written as an alias: `type IPlantReadRepository = IReadRepository<...>` (DDD-40), `type INoteBuilderFactory = IBuilderFactory<NoteBuilder>` (DDD-26).
- The input of a command or a query keeps the `I` too when it is a type: `type INoteDeleteInput = Pick<INotePrimitives, 'id'>` (DDD-6).
- Decided 2026-11-28.

### DDD-14. Layer import matrix

Rows import from columns. Draft from the answer given 2026-11-28:

| From \ To | domain | application | infrastructure | transport |
|---|---|---|---|---|
| domain | — | No | No | No |
| application | Yes | — | No | No |
| infrastructure | Yes | Yes | — | No |
| transport | Yes | Yes | No | — |

- Model: an onion, `domain` <- `application` <- `infrastructure` / `transport`. Dependencies only point inwards.
- Importing inwards is always allowed (for example an infrastructure mapper using a domain builder).
- The two outer layers never import each other, so transport cannot bypass the command/query bus by reaching a repository.
- Application reaches infrastructure only through ports (interfaces in `application/ports/` or domain repository interfaces) wired by dependency injection.
- Decided 2026-11-28. Revised the same day by DDD-16: the earlier `transport` → `infrastructure` allowlist (`guards/`, `decorators/`, `strategies/`) was removed.

### DDD-16. `transport` is driving, `infrastructure` is driven

- `transport`: the outside world starts the communication and the system reacts (HTTP controllers, GraphQL resolvers, guards, request decorators such as `@CurrentUser`, auth strategies, message queue consumers).
- `infrastructure`: the application starts the communication with something external (database repositories, outgoing adapters, message queue publishers).
- The technology does not decide the layer: a consumer and a publisher of the same RabbitMQ queue live in different layers.
- Example path: `transport/shared/guards/{name}/{name}.guard.ts` (DDD-21).
- Found while placing the refresh-token cookie constant (DDD-15): the cookie name is an HTTP detail and lives in `transport`; the guard that reads it therefore lives in `transport` too. The handler never needs the cookie name: it receives the token value through its input.
- Decided 2026-11-28.

### DDD-18. Each side only imports its own repositories

- Files under `application/queries/` and `application/services/read/` must not import a path ending in `-write.repository`.
- Detection uses the import path string (the `-write` suffix from DDD-3), not a folder.
- The write side (`application/commands/`, `application/services/write/`) must not import a path ending in `-read.repository` either.
- A command checks the data it needs through the write side: a `services/write/assert-{x}` service backed by the write repository (for example `assert-plant-name-available`, like gardenia-api's `assert-account-email-available`).
- Rejected: dispatching a query from a command. The read model is updated after the write (from events), so it can be stale: two near-simultaneous renames to "Tomate" would both pass the check.
- `application/commands/` and `application/services/write/` therefore never depend on the query bus or on `application/queries/`.
- Decided 2026-11-28.

### DDD-19. Names are `{entity}-{action}` everywhere

- Every use-case-related name puts the entity first: commands (`plant-create`, `PlantCreateCommand`), queries (`plant-find-by-id`), inputs (`IPlantCreateInput`), results (`IPlantCreateResult`), DTOs, schemas and tools.
- The entity is not a guess, because the context declares it: it is a folder of its `domain/aggregates/` or of its `domain/view-models/` (a context can be read-only and have no aggregate). With `domain/aggregates/note/`, `note-create` is valid, and `create-note`, `notes-find` and `note` are errors. `src/shared/` reads its own.
- A context with no aggregate and no view model yet accepts any entity, so it can start by its commands.
- It applies to the folders of commands, queries, request DTOs, MCP tools and the schemas of MCP and tRPC. Services do not change (`assert-note-exists`, DDD-3 and DDD-5), and neither do consumers, jobs and CLI commands, which often start from something external.
- The names that clients see follow it too, as literal texts: the `name` of an MCP tool is the one of its folder (`note-create`), and `@InputType` receives `{Entity}{Action}Input` (`NoteCreateInput`). Without an argument, GraphQL would publish the name of the class, `NoteCreateGraphqlRequestDto`. The names of queries and mutations (`createNote`) are not checked: they are the verbs of the API.
- Rejected: a list of verbs forbidden at the start (never complete, and `order` or `record` are also entities), and the name of the context (`notes` is not `note`, and a context can have several aggregates).
- Reason: everything about one entity sorts together in the file explorer and autocomplete, and searching `plant-create` finds the whole path from DTO to handler.
- Accepted cost: class names read less naturally in English (`PlantCreateCommand` instead of `CreatePlantCommand`).
- Replaces gardenia-api's mix (`commands/create-plant/` vs `queries/plant-find-by-id/`, REST `create-plant.dto.ts`).
- Decided 2026-11-28; the entity is checked since 2026-12-24 (issue #76).

### DDD-20. DTOs: names, contents and when they are needed

Names:

- Response DTOs: `transport/{protocol}/dtos/{entity}-{protocol}-response/{entity}-{protocol}.response.dto.ts` (for example `plant-graphql.response.dto.ts`, `plant-rest.response.dto.ts`).
- Request DTOs: `transport/{protocol}/dtos/{entity}-{action}-{protocol}-request/{entity}-{action}-{protocol}.request.dto.ts` (for example `plant-create-graphql.request.dto.ts`).
- No grouping folders under `dtos/` (gardenia-api's `requests/`, `responses/` and per-entity folders such as `requests/plant/` go away): the `.request` / `.response` suffix already says it.
- MCP and tRPC only have response DTOs (`note-mcp.response.dto.ts`, `note-trpc.response.dto.ts`): their requests are the schemas in `transport/{mcp,trpc}/schemas/`. tRPC takes the type of the input from the schema, so a request DTO would write it twice.
- Reason: same as repositories in DDD-3; two files with the same name would make file search ambiguous.
- Decided 2026-11-28. MCP added 2026-12-24 (issue #80); tRPC added for issue #105.

Contents: a DTO file has one DTO, named after the file, and nothing else, not even a private function.

| File | Export |
|---|---|
| `note-graphql.response.dto.ts` | class `NoteGraphqlResponseDto` |
| `note-create-graphql.request.dto.ts` | class `NoteCreateGraphqlRequestDto` |
| `note-create-rest.request.dto.ts` | class `NoteCreateRestRequestDto`, or schema `noteCreateRestRequestSchema` |

- The schema is for requests validated with a Standard Schema, such as one of Zod. A response is always a class.
- A page and the result of a command are DTOs of their own: `note-page-rest.response.dto.ts`, `note-created-rest.response.dto.ts`.

When a response DTO is needed:

- REST, gRPC, MCP and tRPC answer with a response DTO, built by a mapper. GraphQL answers with its declared types and needs no mapper.
- Reason: a view model returned as it is makes every field added to it public, and nobody decides it.
- REST: the routes of a controller declare the DTO as their return type (NEST-3).
- MCP: a tool declares `serializeResult`, where it calls the mapper. It is optional in the `IMcpTool` of ddd-kit, and without it the whole result is written as JSON.
- gRPC and tRPC: no rule checks it yet.

```ts
serializeResult(page: PaginatedResult<NoteViewModel>): string {
  return JSON.stringify(this.mapper.toPageResponse(page));
}
```

A mapper writes each field. In `transport/*/mappers/`, a method whose return type ends in `ResponseDto`, also inside `Promise`, returns an object literal without a spread:

```ts
toResponse(note: NoteViewModel): NoteRestResponseDto {
  return { id: note.id, title: note.title }; // valid
  return note; // error: compiles, and leaks every field of the view model
  return { ...note }; // error: the same
}
```

- TypeScript only reports extra fields in an object literal, so the other two compile.
- Nested literals follow the same rule. Copying a list (`tags: [...note.tags]`) and mapping one (`items: page.items.map((item) => this.toResponse(item))`) are valid.
- Known limit: the rule does not read what a field holds, so `author: note.author`, or a spread inside the callback of a `map`, is not reported. Methods that return an array or a union of DTOs are not checked either.
- Rejected: answering with the view model and calling it the contract of the API (it also serves GraphQL, MCP and other contexts, so a change for one changes the others), and filtering the fields when serializing (found at run time, and needs a declaration of the fields anyway).
- Decided 2026-12-24 (issue #80).

### DDD-15. Shared constants live in their own file

- DDD itself says nothing about constants files; it says a value object protects its own invariants, so a limit such as a name's max length stays with the value object (for example `static readonly MAX_LENGTH = 100`).
- The lint checks it in the options a value object gives to `super(...)`: a limit is a `static readonly` member of the same class. Whoever needs it reads it from there (`title: p.string().length(NoteTitleValueObject.MAX_LENGTH)` in the ORM entity), so the column and the domain cannot disagree.

  ```ts
  export class NoteTitleValueObject extends StringValueObject {
    static readonly MAX_LENGTH = 120;

    declare protected readonly brand: typeof NoteTitleValueObject;

    constructor(value: string) {
      super(value, { minLength: 1, maxLength: NoteTitleValueObject.MAX_LENGTH });
    }
  }
  ```

  - Errors: a number without a name, an imported constant, a constant of the same file, a member of another class, and a static member that is not `readonly`.
  - `0` and `1` need no name. Regular expressions, texts and booleans are not limits, and neither is `values`, the list of a closed set, which can come from `domain/constants/`, nor `version`, the format of a UUID (`super(value, { version: 4 })`).
  - Not checked: options that are not an object literal, and the same number written in another file.
  - Rejected: `no-magic-numbers` of ESLint. It also reports the numbers of a validation, and accepts an imported constant.
  - Decided 2026-12-24 (issue #79).
- A constant shared by several files goes in its own file.
- ESLint analyses one file at a time, so "used in several files" is detected through `export`: an exported constant must live in a constants file; a non-exported one stays private to its file.
- Rejected: detecting repeated values across files. It needs whole-project analysis (breaks ESLint caching and editor determinism), and equal values do not imply equal meaning.
- A constant is an exported `const` initialised with a literal value (for example `export const REFRESH_TOKEN_COOKIE = 'refresh_token'`).
- Exported functions are not constants (`export const toSlug = (value: string) => ...`); a shared helper like that belongs in a kit, not in a constants file.
- Array and object literals made only of literals count as constants (`export const PLANT_STATUSES = ['active', 'archived'] as const`).
- Anything initialised by a call is not a constant (`export const createPlantSchema = z.object(...)`): it follows the rules of its own kind (for example `transport/mcp/schemas/`).
- Location: the constants file lives in the layer that owns the concept, under `{layer}/.../constants/{name}/{name}.constants.ts` (DDD-2).
- Exactly one exported constant per file, named after the file (`plan-3d.constants.ts` exports `PLAN_3D`). Example: `transport/shared/constants/refresh-token-cookie/refresh-token-cookie.constants.ts` exports only `REFRESH_TOKEN_COOKIE`.
- Rejected: several related constants per file. "Related" cannot be checked by a rule; one per file is fully deterministic. Accepted cost: one folder and one file per constant.
- Decided 2026-11-28.
- A closed value set keeps its derived type in the same file: a `.constants.ts` may also export at most one type, with any PascalCase name (singular/plural cannot be derived from the file name). Example: `domain/.../constants/sort-directions/sort-directions.constants.ts` exports `SORT_DIRECTIONS = ['asc', 'desc'] as const` and `type SortDirection = (typeof SORT_DIRECTIONS)[number]`. The runtime list lets the driving layer validate input without repeating the values; a TypeScript `enum` is not an alternative (not erasable syntax, and it emits a runtime object anyway).
- Rejected: allowing the pattern in any file (it reopens exported constants everywhere) and a new `.enum.ts` category (one more category for the same role).
- Decided 2026-12-10 (issue #24).

### DDD-22. `ddd` in frontend projects

> Replaced by [CTX-1](./contexts.md#ctx-1-a-frontend-is-organised-by-contexts-without-the-layers-of-ddd) for applications (issue #102): the layers do not fit a frontend, whose business rules live in the api. `ddd({ drivingLayer: 'presentation' })` throws unless `layout` is `'library'` (DDD-31), where the folders are free and only the contents below are checked. The rest is kept as history.

- Frontend use-cases (today in `application/use-cases/`) behave as commands or queries, so the frontend uses `application/commands/` and `application/queries/` too.
- A frontend handler persists or reads by calling the backend API. The application starts that communication, so the API client lives in `infrastructure` (DDD-16).
- The same technology plays opposite roles on each side. In a backend, GraphQL and REST are inbound: they live in `transport/{protocol}/`. In a frontend they are outbound: repositories that implement application ports live in `infrastructure/api/{protocol}/`.
- Closed lists with `drivingLayer: 'presentation'`:
  - `infrastructure/api/{protocol}/`, the own backend: `graphql`, `rest`, `grpc-web`, `websocket`, `trpc`.
  - `infrastructure/persistence/{technology}/`, data kept in the browser: `local-storage`, `indexed-db`.
- With `drivingLayer: 'transport'`, `persistence/` uses the backend list in DDD-21 and `infrastructure/api/` does not exist.
- Third-party APIs called from a frontend still use `apis/{provider}/`. `api/` and `apis/` cannot be mixed up silently: the first only accepts the protocols above, the second only adapters.
- Kinds under `infrastructure/api/{protocol}/`, besides `mappers/` and `repositories/` (`{entity}-{read|write}-{protocol}.repository.ts`):

| Protocol | Folder | File | Only export |
|---|---|---|---|
| `graphql` | `queries/{entity}-{action}/` | `plant-find-by-id.graphql-query.ts` | `PLANT_FIND_BY_ID_QUERY` |
| `graphql` | `mutations/{entity}-{action}/` | `plant-create.graphql-mutation.ts` | `PLANT_CREATE_MUTATION` |
| `graphql` | `fragments/{name}/` | `plant-fields.graphql-fragment.ts` | `PLANT_FIELDS_FRAGMENT` |
| `graphql` | `responses/{name}/` | `plant.graphql-response.ts` | `IPlantGraphqlResponse` |
| `rest` | `responses/{name}/` | `plant.rest-response.ts` | `IPlantRestResponse` |
| `grpc-web`, `websocket`, `trpc` | `entities/{name}/` | `plant.entity.ts` | not checked |

- The classes of `mappers/` and `repositories/` are named after the file, as in `persistence/` (DDD-40).

- The suffixes name the protocol because `.query.ts` belongs to application queries: one suffix means one kind (DDD-9).
- `fragments/` holds field lists shared by several operations, which import and interpolate them (issue #56).
- REST has no operation files: there is no document to separate, so the URL and the method stay in the repository.
- `ddd({ api: ['graphql', 'rest'] })` declares the protocols a project uses, several at once:
  - only the declared protocols are allowed under `infrastructure/api/`; `persistence/` is not affected;
  - with `graphql`, the "only export" column above is checked, and `gql` (tagged template or call) is an error outside `queries/`, `mutations/` and `fragments/`. `transport/` is exempt, for projects that configure both driving layers;
  - with `rest`, the "only export" column of `responses/` is checked too (issue #93);
  - when omitted, the five protocols are accepted and the content rules stay off;
  - it throws without the `presentation` driving layer, and the `nestjs` entry point does not take it.
- Migration: move `infrastructure/persistence/{graphql,rest,grpc-web,websocket}/` to `infrastructure/api/`. In `graphql` and `rest`, `entities/` becomes `responses/`.
- Rejected: treating the backend API as the frontend's persistence (the first version of this decision: it hid the difference between calling a server and storing data in the browser), `infrastructure/backend/` as the name, and reusing `infrastructure/apis/{provider}/` (mixes the own backend with third-party APIs and loses the protocol level).
- Decided 2026-12-02; revised for issue #53.

Baseline observed in `sisques-labs/gardenia-web` (reviewed 2026-11-28):

- Contexts live in `src/core/{context}/` (backend: `src/contexts/{context}/`). Shared code in `src/shared/{domain,infrastructure,presentation,lib,config}`.
- Layers: `domain/`, `application/`, `infrastructure/`, `presentation/`. `presentation` plays the driving role that `transport` plays in the backend.
- `application/`: `use-cases/{name}/{name}.use-case.ts` + spec, `interfaces/`, `ports/` (`plants.repository.port.ts`).
- `infrastructure/repositories/graphql/`: `plants.gql.repository.ts`, plus `mutations/`, `queries/` and `responses/` with GraphQL documents.
- `presentation/`: `components/`, `hooks/` (`use-{name}.hook.ts`), `screens/`, each in its own folder with `.spec.tsx` and `.stories.tsx`.
- Naming is mixed here too: `create-plant.use-case.ts` vs `plant-create.mutation.ts`.
- The driving layer keeps a meaningful name per project type: `transport` in backends, `presentation` in frontends. Neither name fits the other side (a resolver presents nothing; a form is not a transport).
- `ddd` is a factory, `ddd({ drivingLayer })`, because `eslint-plugin-project-structure` receives its options when the config array is built; flat config `settings` are only readable by rules at lint time, too late for it. The factory also sets `settings.jsisques.drivingLayer` for the custom rules, so the value has a single source.
- Framework entry points re-export a preconfigured `ddd`:
  - `nestjs`: `export const ddd = () => coreDdd({ drivingLayer: 'transport' })`.
  - `react`: `drivingLayer: 'presentation'`; `nextjs` re-exports the `react` one.
  - `astro`: `drivingLayer: 'presentation'` (ASTRO-2, added 2026-12-02).
- Usage: `import nestjs, { ddd } from '@jsisques/eslint-config/nestjs'; export default [...nestjs(), ...ddd()];`
- Every entry point factory accepts `severity?: 'error' | 'warn'`, default `'error'` (issue #28): it controls only the severities this package sets itself; upstream preset severities stay untouched.
- Projects without a framework call `ddd({ drivingLayer })` from `@jsisques/eslint-config/ddd`; the parameter is required (no default, which would fail silently in a frontend).
- Dependency direction mirrors DDD-14: framework entry points depend on `ddd`, never the other way round.
- Decided 2026-11-28. Revised the same day: replaces the first version, where framework entry points declared `drivingLayer` only through `settings`.

### DDD-23. Bounded contexts live in `src/contexts/` everywhere

- Backend and frontend both use `src/contexts/{context}/`. gardenia-web's `src/core/{context}/` is renamed.
- Reason: unlike the driving layer, the different name had no meaning behind it.
- Decided 2026-11-28.

### DDD-24. Outside contexts: `src/shared/` and `src/core/` only

- Test: would a business expert understand what it is?
- `src/shared/`: shared kernel. Code with business meaning used by several contexts (for example `space-context`, `tenant-repository`). Layered like a context (`shared/domain/`, `shared/application/`, ...), so DDD-14 and DDD-16 apply unchanged.
- `src/core/`: technical cross-cutting code with no business meaning (config, health, filters, observability, logging, framework decorators, MCP and messaging bootstrapping).
- `src/support/` is removed; its content (logging) moves to `src/core/`. gardenia-api's `src/shared/decorators/` (NestJS decorators) also moves to `src/core/`.
- Contexts may import from `src/shared/`.
- `domain` (of a context or of `src/shared/`) never imports from `src/core/`: `core` holds framework code, and importing it would bypass NEST-2.
- `application`, `infrastructure` and the driving layer may import from `src/core/` (for example a handler using the core logger). `application` already depends on the framework through NEST-1, so this adds no new coupling.
- `src/core/` never imports from `src/contexts/`.
- Composition root: files placed directly in `src/` (for example `main.ts`, `app.module.ts`) and directly in `src/contexts/` (for example `contexts.module.ts`) may import from anywhere. They wire the application; detection is by location, not by file name.
- Context composition root: files placed directly in `src/contexts/{context}/` (for example `plants.module.ts`) may import from every layer of their own context. DDD-14 applies to files inside the layers, not to them.
- `src/shared/` never imports from `src/contexts/`.

### DDD-25. Imports between contexts

- Only files under `infrastructure/contexts/{target}/` may import from another context, and only from `{target}`.
- One exception (DDD-38): `transport/{messaging technology}/consumers/**` of a context may import `application/integration-events/**` of any context, and nothing else of it.
- Allowed from the target context:
  - command and query classes, inputs and results: `application/commands/**` and `application/queries/**` (`.command.ts`, `.query.ts`, `.input.ts`, `.result.ts`), to dispatch through the bus;
  - its view models (`domain/view-models/**`) as type-only imports (`import type`), to read query results.
- Never allowed: handlers, aggregates, value objects, repositories or any other file of the target context.
- The adapter translates the target's view model into the caller's own one (anti-corruption layer, for example `PlantQrViewModel`), so the rest of the caller never sees the other context's model.
- Accepted trade-off: a field rename in the target's view model breaks the adapter at compile time; that is the desired early signal.
- Rejected for now: a public API file per context (`index.ts`), more ceremony for the same guarantee.
- Decided 2026-11-28.
- Enforcement of the type-only view model import (decided 2026-12-02): `@typescript-eslint/no-restricted-imports` with `allowTypeImports: true`. The `ddd` factory already generates one config block per (context, target) pair; each block adds a `regex` pattern on the target's `domain/view-models/`. A custom rule is written only if a spike shows this misses relative paths or path aliases (`@/contexts/...`).

### DDD-26. Builders

Observed 2026-11-28:

- gardenia-api `domain/builders/plant.builder.ts`: `@Injectable()` class extending `BaseBuilder<PlantAggregate, PlantViewModel>`, holding mutable fields (`_name`, `_spaceId`, ...) set by `with*()` methods, with `build()` (aggregate) and `buildViewModel()` (view model). NestJS providers are singletons by default, so one builder instance is shared by every caller.
- house-radar `domain/builders/listing/`:
  - `listing.builder.ts`: plain class extending `Builder<ListingAggregate>` (no decorator), `with*()` methods taking value objects, `requiredFields()` + `validate()`, `build()` returns only the aggregate.
  - `listing-builder.factory.ts`: `ListingBuilderFactory implements IBuilderFactory<ListingBuilder>` with `create(): ListingBuilder { return new ListingBuilder(); }`, plus the DI token `LISTING_BUILDER_FACTORY_TOKEN`. The factory is what gets injected (`listings.module.ts`).
  - `listing.builder.spec.ts`.

Problem: a stateful builder registered as a singleton is shared by concurrent requests; one request's `with*()` calls overwrite another's before `build()`. It fails silently and only under concurrency, so tests rarely catch it.

Decided (house-radar design):

- A builder is a plain stateful class with no constructor parameters. A fresh instance is used per build.
- A builder is never injected. Inject its factory instead: `{name}-builder.factory.ts` exports `{Name}BuilderFactory` with `create(): {Name}Builder` returning `new {Name}Builder()`. The factory holds no state.
- Lint (`ddd`): a constructor parameter, or a property with `@Inject()`, whose type name ends in `Builder` is an error; it must be the factory interface (`I{Name}BuilderFactory`).
- `@Injectable()` on a builder is already impossible: builders live in `domain`, where NEST-2 forbids `@nestjs/*`.
- `builders/{name}/` must contain `{name}.builder.ts`, `{name}-builder.factory.ts` and `{name}.builder.spec.ts`.
- A builder builds one thing only. gardenia-api's `PlantBuilder` mixes both sides: `_species` and `_qr` are used only by `buildViewModel()`, never by `build()`. Aggregate builders build aggregates (house-radar design).
- View models have no builder: they are built with `new {Name}ViewModel(props)` (DDD-8). An aggregate builder earns its place by generating ids and applying defaults for new aggregates (`ListingIdValueObject.generate()`, `ListingStatusValueObject.active()`); a view model is built from data that already exists, so there is nothing to generate or default, and a builder would only add a class, a factory, a token and a spec.
- Lint: `builders/` contains aggregate builders only; a builder whose `build()` returns a view model is an error.
- Decided 2026-11-28.

Names and state (issue #88):

| File | Exports |
|---|---|
| `note.builder.ts` | class `NoteBuilder` |
| `note-builder.factory.ts` | class `NoteBuilderFactory`, type or interface `INoteBuilderFactory`, constant `NOTE_BUILDER_FACTORY_TOKEN` |

```ts
export const NOTE_BUILDER_FACTORY_TOKEN = Symbol('NOTE_BUILDER_FACTORY_TOKEN');

export type INoteBuilderFactory = IBuilderFactory<NoteBuilder>;

export class NoteBuilderFactory implements INoteBuilderFactory {
  create(): NoteBuilder {
    return new NoteBuilder();
  }
}
```

- The three exports of the factory are required, and there are no others. A builder file exports no other class; its other declarations are free, except exported literal constants (DDD-15).
- The names are fixed because `no-injected-builder` recognises a builder by its name: one called `NoteMaker` could be injected.
- The token follows DDD-40: it ends in `_TOKEN` and is a `Symbol` with its own name as a literal text. It is also required with layout `library`.
- The factory has no instance properties and no constructor parameters, and `create()` only returns `new {Name}Builder()`. A factory that keeps a builder (`this.last ??= new NoteBuilder()`) is again one builder shared by every request.
- Not detected: state that the factory inherits from a base class.
- Rejected: tokens without a suffix, like the ones of the kits. They are shorter, but `NOTE_BUILDER_FACTORY` can be read as the factory itself.
- Decided 2026-12-25 (issue #88).

Only the builder constructs an aggregate (issue #66):

- `new` on an aggregate is an error outside `*.builder.ts`: in handlers, services, mappers, repositories and the aggregate itself (`new this()` too). Specs follow the same rule.
- A handler builds the aggregate with the builder and then calls its `create()`, an instance method that only records the creation event. A persistence mapper uses the same builder and does not call `create()`, so loading a stored aggregate records no event.
- Event sourcing has no exception: the `create` callback of ddd-kit's `EventSourcedRepository` is a plain function from an id to an empty aggregate, so it can use the builder: `create: (id) => builders.create().withId(id).build()`. That builder lists only the id in `requiredFields()`; the events supply the rest.
- The aggregate is recognised by its import (a module ending in `.aggregate`, with or without extension), not by its class name, so the rule does not depend on DDD-37.
- Not detected: an aggregate re-exported by a module that does not end in `.aggregate`, or used through a namespace import (`new notes.Note()`).

### DDD-27. Grouping folders in `presentation` come from a closed list

> Replaced by [CTX-2](./contexts.md#ctx-2-the-folders-come-from-a-closed-list) (issue #102). Not checked in a library, whose folders are free (DDD-31).

Applies only when `drivingLayer` is `'presentation'` (DDD-22). Moved from REACT-1 on 2026-12-02 so that every frontend framework (`react`, `nextjs`, `astro`) shares it.

| Folder | Holds |
|---|---|
| `components/` | Reusable UI components |
| `hooks/` | Custom hooks |
| `screens/` | The view bound to a route; the framework's routing only imports screens |
| `layouts/` | Wrappers shared by several screens |
| `providers/` | Context providers |
| `stores/` | Client state stores |

- Applies to `presentation/` in every context and in `src/shared/presentation/`.
- Any other folder is an error. Adding a value loosens the rule (`feat:`, minor), like DDD-3.
- A framework without hooks or providers (a pure Astro site) simply does not use those folders.
- Decided 2026-12-02.

### DDD-28. Presentation main file names carry a suffix per kind

> Since issue #102 this only applies to a library with `drivingLayer: 'presentation'` (DDD-31). In a frontend application, see [CTX-5](./contexts.md#ctx-5-names-of-files-and-exports). The names and their reasons are the same.

Applies only when `drivingLayer` is `'presentation'`. Moved from REACT-3 on 2026-12-02.

| Kind | Folder | Main file | Export for `note` |
|---|---|---|---|
| `components` | `components/{name}/` | `{name}.component.{tsx,astro}` | `Note` |
| `screens` | `screens/{name}/` | `{name}.screen.{tsx,astro}` | `NoteScreen` |
| `layouts` | `layouts/{name}/` | `{name}.layout.{tsx,astro}` | `NoteLayout` |
| `providers` | `providers/{name}/` | `{name}.provider.tsx` | `NoteProvider` |
| `hooks` | `hooks/use-{name}/` | `use-{name}.hook.ts` | `useNote` |
| `stores` | `stores/{name}/` | `{name}.store.ts` | `useNoteStore`, or `$note` if it is not a hook |

- The allowed extension is the framework's component format; the factory accepts both, since an Astro project with React islands has both.
- Spec and story files share the main file's base name (`{name}.component.spec.tsx`, `{name}.component.stories.tsx`). Which ones are required is framework-specific (REACT-2, ASTRO-4).
- Same convention as the backend suffixes (`.vo.ts`, `.handler.ts`); keeps the existing `use-{name}.hook.ts` from gardenia-web.
- Rejected: no suffix (`{name}.tsx`), with the kind given only by the folder.
- Decided 2026-12-02.
- The export takes its name from the file, also as a default export (issue #93):
  - A component has no suffix because it is used in JSX all the time. The other kinds say what they are.
  - `react-hooks` recognizes a hook by its `use` prefix, so its rules do not apply to a hook with another name.
  - `$note` is the convention of nanostores. Rejected: `noteStore`, which would also accept a hook without its `use` prefix.
  - It is a function, an arrow function, a class or the result of a call, such as `memo(...)`, `forwardRef(...)` or `create(...)`. Types and interfaces can be exported next to it; anything else, such as a second component or a context, cannot. What is not exported is free.
  - Specs and stories are not checked, and neither is DDD-15 in them: a story exports many constants.
  - Not checked: `.astro` files, which export no name, and a default export without a name (`export default () => ...`, `export default memo(Note)`).

### DDD-29. Only hooks and stores import `application`

> Since issue #102 this only applies to a library with `drivingLayer: 'presentation'` (DDD-31). In a frontend application, see [CTX-3](./contexts.md#ctx-3-what-each-folder-imports).

Applies only when `drivingLayer` is `'presentation'`. Moved from REACT-4 on 2026-12-02.

- Within `presentation`, only `hooks/` and `stores/` may import from `application` (commands, queries and their handlers). They are the boundary between the UI and the use cases.
- `components/`, `screens/`, `layouts/` and `providers/` reach `application` only through hooks or stores.
- Narrows DDD-14 inside the driving layer; the layer matrix itself is unchanged.
- Rejected: also letting screens call handlers (logic split between screens and hooks), and no restriction inside `presentation`.
- Decided 2026-12-02.

### DDD-30. Import direction between presentation kinds

> Since issue #102 this only applies to a library with `drivingLayer: 'presentation'` (DDD-31). In a frontend application, see [CTX-3](./contexts.md#ctx-3-what-each-folder-imports).

Applies only when `drivingLayer` is `'presentation'`. Moved from REACT-5 on 2026-12-02.

| From | May import |
|---|---|
| `screens` | `layouts`, `components`, `hooks`, `stores`, `providers` |
| `layouts` | `components`, `hooks`, `providers` |
| `components` | `components`, `hooks` |
| `hooks` | `hooks`, `stores` |
| `providers` | `hooks`, `stores` (a provider exposes state to its subtree and renders no UI of its own) |
| `stores` | — (only `application`, DDD-29) |

- A spec or a story has the limits of its kind, and can also import the main file of its own folder: `note-list.screen.spec.tsx` imports `./note-list.screen`, but not another screen (issue #101). Rejected: leaving specs and stories out of this decision, because the spec of a component could then depend on a page.
- Nothing else in `presentation` imports `screens`; only the framework's routing does (Next.js `app/`, Astro `src/pages/`).
- Prevents cycles and components that depend on pages or layouts.
- Layouts mount providers: app-wide providers (theme, session, query client) live in a root layout, for example `src/shared/presentation/layouts/root/`, which the framework's root route imports (NEXT-1).
- Rejected: only forbidding imports of `screens`, and no rules inside `presentation`.
- Decided 2026-12-02.

### DDD-31. Libraries keep their layers directly in `src/`

- A package that ships DDD building blocks organised by layer (for example `@jsisques/ddd-kit`) has no bounded contexts: its layers sit directly in `src/` (`src/domain/`, `src/application/`, `src/infrastructure/`, plus its driving layers). It opts in with `ddd({ layout: 'library', drivingLayer })`; `layout` defaults to `'application'`, the layout of the rest of this document.
- `drivingLayer` also accepts an array: a kit that provides building blocks for backends and frontends passes `['transport', 'presentation']`.
- With layout `library`:
  - `src/` holds only the layers and loose files such as `index.ts`, its public surface; those files have no import limits. `src/contexts/`, `src/shared/` and `src/core/` are errors: a library has no contexts, and `src/core/` would be a way around the layers.
  - Inside each layer, the interior is free: any sub-folder and any file name. A kit library declares its own kind folders (`aggregate-root/`, `querying/`, `value-objects/`, `persistence/`, `messaging/`, …) and file names; the artifact conventions of DDD-2, DDD-9, DDD-21 and DDD-27 are not enforced inside library layers. Only the layer skeleton above is checked.
  - Content rules (DDD-8, DDD-11, DDD-17, DDD-26 and the rest) apply to `src/{layer}/` as they apply to a context.
- `presentation`, alone or in an array, is only for this layout: a frontend application uses `contexts()` (CTX-1).
- With several driving layers:
  - Each one follows the onion of DDD-14 and they never import each other: `transport` and `presentation` are both outer layers.
  - `settings.jsisques.drivingLayer` holds the array; with a single driving layer it stays a string.
- Rejected: a separate entry point for libraries (duplicates public API), and only accepting an array so the kit moves its layers to `src/shared/` (forces a context-free package to fake an application layout).
- The `nestjs` entry point's own rules (NEST-1 to NEST-3) still target `src/contexts/` and `src/shared/`; a library does not use it.
- Decided 2026-12-09 (issue #20); redefined 2026-12-21 (issue #30): the clause "Inside each layer, the folder structure is the same as in a context" was superseded by the free-interior rule above, so framework-free kit libraries pass `project-structure/folder-structure` with their own kind folders.

### DDD-32. Modules of other folders are imported through the alias

- Inside `src/`, only `./` is relative: `./plant.aggregate`, `./nested/file`. Anything that needs `../` uses the path alias of `src/`, such as `@/contexts/plants/domain/...`. Specs follow the same rule.
- The alias comes from the `paths` of `tsconfig.json` (`"@/*": ["./src/*"]`), so the import limits of DDD-14 to DDD-30 apply to it as to a relative path. TypeScript does not rewrite it: without a bundler, resolve it after compiling, for example with `tsc-alias`.
- Files outside `src/`, such as `test/`, have no limit.
- Not with layout `library`: consumers cannot resolve an alias in what it publishes.
- Not checked: the paths given to `require`, `vi.mock` or `jest.mock`.
- Rejected: allowing one level (`../`), which keeps two ways to write the same import.
- Decided 2026-12-24.

### DDD-33. Aggregates have no static methods

- An aggregate has no static methods, getters or setters, and no static property holding a function. A `static create()` would be a second way to build it, next to its builder (DDD-26).
- Creation is an instance method, `create(): void`, that records the creation event.
- Static properties that hold data are allowed (`static readonly MAX_TAGS = 10`).
- It does not apply to value objects: `ListingIdValueObject.generate()` stays valid.
- Decided 2026-12-24 (issue #66).

### DDD-34. Value objects declare a brand

- Every concrete exported value object that extends another class declares its own type as brand; it has no runtime cost:

  ```ts
  export class NoteIdValueObject extends UuidValueObject {
    declare protected readonly brand: typeof NoteIdValueObject;
  }
  ```

- Rationale: TypeScript compares types by structure, so without a brand two value objects with the same members are the same type, and `new Note({ title: content, content: title })` compiles.
- `protected` is required: a public `typeof` brand still compares by structure and separates nothing.
- `typeof` the class instead of a string literal: a name that does not exist fails to compile, and the IDE renames it with the class.
- Abstract classes are exempt: they are bases.
- Decided 2026-12-24 (issue #66).

### DDD-35. The fields of a command are value objects

- The input (`I{Name}Input`) has plain values: it is what a transport can build.
- The constructor of the command converts them, so a command with invalid data cannot exist.
- The handler receives value objects and converts nothing.

  ```ts
  export class CreateNoteCommand extends Command<ICreateNoteResult> {
    readonly title: NoteTitleValueObject;
    readonly pinned: NotePinnedValueObject;

    constructor(input: ICreateNoteInput) {
      super();
      this.title = new NoteTitleValueObject(input.title);
      this.pinned = new NotePinnedValueObject(input.pinned);
    }
  }
  ```

- With `convertFields` of ddd-kit, the error says which fields of the input are wrong. Its result may be in a local variable (DDD-17):

  ```ts
  constructor(input: ICreateNoteInput) {
    super();
    const fields = convertFields(input, {
      title: (title) => new NoteTitleValueObject(title),
      pinned: (pinned) => new NotePinnedValueObject(pinned),
    });
    this.title = fields.title;
    this.pinned = fields.pinned;
  }
  ```

- No exception for simple values: booleans, dates and enums are value objects too (`BooleanValueObject`, `DateValueObject` and `EnumValueObject` of ddd-kit).
- Arrays of value objects, optional fields and unions with `null` or `undefined` are allowed.
- The rule reads the written type, so every field needs one. A value object is a type imported from a `.vo` module or from a package: a shared kernel can export value objects under any name, so types of packages are not checked further.
- Fields inherited from `Command` are not checked. A parameter property of the constructor is a field like the others.
- The input imports no value object. Otherwise each transport would repeat the conversion.
- The input may be a type derived from the primitives of the aggregate, so its fields are not written twice (issue #116):

  ```ts
  // note-update.input.ts
  export type INoteUpdateInput = Pick<INotePrimitives, 'id'> & Partial<Pick<INotePrimitives, 'title' | 'content'>>;
  ```

- Derive it from the primitives and not from `INoteProps`, whose fields are value objects. Not checked: the rule reads one file and only sees what it imports.
- An interface is still valid, for an input with fields that the aggregate does not have, such as a file or a confirmation.
- It does not apply to queries: many carry a `Criteria`, which is not a value object.
- Decided 2026-12-24 (issue #70).

### DDD-36. Shape of domain events

- `note-created.event.ts` exports `NoteCreatedEvent`, and no other class. An abstract event follows the same rule. Interfaces, types and any other declaration of the file stay allowed, except exported literal constants (DDD-15).
- The class declares `static readonly EVENT_NAME` with a literal text in `UPPER_SNAKE_CASE`: the stable name used to store and route the event. TypeScript cannot require a static member in a subclass, so a forgotten one is not found when compiling. An abstract event does not need it.
- `EVENT_NAME` does not have to match the name of the class. It is stored with the events, so a class that is renamed keeps the old value.
- The data of an event is in `data`, its only instance property: `readonly`, with a written type. A log, an audit or an event store can then read any event without knowing which one it is.
- An event with no data of its own has no instance property: its metadata already says which aggregate it is about.
- The data is plain: an event imports no value object. It is the opposite of a command (DDD-35): a command stays inside the context, and an event is stored and read later.
- The event builds its own metadata, and the aggregate says who it is: it passes `{Class}.name` as `aggregateType`, and the event writes `props.aggregateType`.

  ```ts
  // domain/events/note-created/note-created.event.ts
  export class NoteCreatedEvent extends DomainEvent {
    static readonly EVENT_NAME = 'NOTE_CREATED';

    readonly data: INotePrimitives;

    constructor(props: INoteCreatedEventProps) {
      super(
        generateEventMetadata({
          aggregateId: props.data.id,
          aggregateType: props.aggregateType,
          aggregateVersion: props.aggregateVersion,
          occurredAt: props.occurredAt,
        }),
      );
      this.data = props.data;
    }
  }

  // domain/aggregates/note/note.aggregate.ts
  create(): void {
    this.record(
      new NoteCreatedEvent({
        aggregateType: NoteAggregate.name,
        aggregateVersion: this.version + 1,
        occurredAt: this.createdAt.value,
        data: this.toPrimitives(),
      }),
    );
  }
  ```

- `{Class}.name` is the only accepted form in an aggregate: a text, a constant, another class or `this.constructor.name` is an error.
- `.name` is read at run time, with two consequences:
  - Renaming the class changes the value of the new events, and the stored ones keep the old one. If something filters by `aggregateType`, the rename needs a migration.
  - A bundler that minifies class names breaks it. A server compiled with `tsc` is not affected; one that is bundled must keep the names (`keepNames` in esbuild, `keep_classnames` in terser).
- Specs are not checked: a test should write the expected text.
- It does not apply to integration events, which have their own envelope in ddd-kit and their own contract (DDD-38).
- Rejected: importing the aggregate in the event to read its name (both files would import each other), and a fixed text in a constant (it repeats the name of the class and can be wrong).
- Not checked: two events with the same `EVENT_NAME`. It needs to read several files, and a rule of ESLint reads one.
- Decided 2026-12-24 (issue #74). The name of the class and `EVENT_NAME` were added in issue #90.

### DDD-37. The aggregate class is `{Name}Aggregate`

- `note.aggregate.ts` exports `NoteAggregate`, and no other class.
- Reason: events store the name of the class (DDD-36), so it cannot depend on the taste of each file.
- The only interface or type the file declares, exported or not, is `INoteProps` (issue #114). Any other type is derived from it where it is used, so the type of a prop is written once:

  ```ts
  // note.aggregate.ts
  update(changes: Partial<Pick<INoteProps, 'title' | 'content'>>): void
  ```

- Use `Pick` and not `Omit`: with `Omit`, a prop added later can be updated without anyone deciding it.
- Any other declaration of the file stays allowed, except exported literal constants (DDD-15).
- With `layout: 'library'` the types of the file are free (DDD-31). Specs are not checked.
- Not checked: the same copy written inline, `update(changes: { title?: NoteTitleValueObject })`.
- Rejected: comparing the fields of each type with the props (harder to explain, and a renamed field escapes it), and leaving it to code review (it is found late, and in each project again).
- Decided 2026-12-24 (issue #74).

### DDD-38. Integration event contracts

- A domain event is read by its own context and changes with the model. An integration event is read by other contexts and applications: it is a public promise, and it only changes with a new version. They live apart, so renaming a field of the aggregate never breaks a consumer.
- The contract lives in `application/integration-events/{name}/{name}.integration-event.ts` of the context that publishes it, or of `src/shared/`. `{name}` is `{name}-{past-verb}`, like a domain event. It is in `application` because publishing is something the application does; the model does not know who listens.
- It has no spec: it is a definition (DDD-7).
- The file exports one constant, `{name}Contract`, one type, `{Name}Payload`, and nothing else. The constant is an object, or a call that receives the object first. As in DDD-15, the type has a maximum and not a minimum: a missing type is not reported.

  ```ts
  // application/integration-events/note-created/note-created.integration-event.ts
  import { z } from 'zod';

  export const noteCreatedContract = {
    name: 'note.created',
    version: 1,
    payload: z.object({ noteId: z.uuid(), title: z.string(), createdAt: z.iso.datetime() }),
  };

  export type NoteCreatedPayload = z.infer<typeof noteCreatedContract.payload>;
  ```

- The contract has exactly `name`, `version` and `payload`, the fields of `IEventContract` in ddd-kit. `version` is a literal integer, 1 or more. `name` is a literal text: with its dots replaced by hyphens, it is the name of the folder (`order-line.added` in `order-line-added/`).
- A later version lives next to the first one, in a folder that ends in `-v{n}`, because both are published while the consumers move: `note-created-v2/` has the name `note.created` and `version: 2`, and exports `noteCreatedV2Contract` and `NoteCreatedV2Payload`. Without the suffix, the version is 1.
- The contract only imports packages: nothing from `domain`, from its own context, from another one, from `src/shared/` or from `src/core/`. If the schema used a constant or an interface of the model, a change in the model would silently change what the consumers receive.
- The consumers of a context import the contracts of the others (exception of DDD-25) and turn them into a command of their own context, so the rest never sees the contract. The consumers of `src/shared/` cannot, because the shared kernel never imports a context (DDD-24). A consumer in another application writes its own copy.
- `layout: 'library'` is not affected: the interior of its layers is free (DDD-31).
- Rejected: `domain/integration-events/` (the domain would know the public contract and need a schema library), `infrastructure/messaging/{technology}/` (the contract does not depend on the broker, and `application` cannot import `infrastructure`), a package with all the contracts (too much for contexts of one application; still possible), and a copy per consumer inside one application (the compiler can check both sides).
- Not checked: that a published contract does not change. It needs the previous version of the file, so it belongs to CI.
- Decided 2026-12-24 (issue #75).

### DDD-39. The value object class is `{Name}ValueObject`

- `note-title.vo.ts` exports `NoteTitleValueObject`, and no other class. An abstract value object follows the same rule. The file keeps its `.vo.ts` suffix (DDD-1).
- Reason: the other classes with a fixed name carry their kind (`NoteAggregate`, `NoteCreateCommand`), and ddd-kit already writes `StringValueObject` or `DateValueObject`. Away from its import, `NoteContent` could be a DTO, a view model or a type.
- Interfaces, such as the props of a value object with several values, types and any other declaration of the file stay allowed, except exported literal constants (DDD-15).
- Rejected: a free name (it is shorter, but it was the only class of the domain with a fixed base in the kit and no fixed name), and the suffix `Vo` (ddd-kit writes `ValueObject`).
- Decided 2026-12-25 (issue #85).

### DDD-40. The exports of a file are named after it

- The name is the one of the file, suffix included:

| File | Exports |
|---|---|
| `domain/view-models/`: `note.view-model.ts` | class `NoteViewModel` |
| `domain/exceptions/`: `note-not-found.exception.ts` | class `NoteNotFoundException` |
| `domain/primitives/`: `note.primitives.ts` | interface `INotePrimitives` |
| `domain/repositories/`: `note-read.repository.ts` | type or interface `INoteReadRepository`, constant `NOTE_READ_REPOSITORY_TOKEN` |
| `application/ports/`: `note-notifier.port.ts` | type or interface `INoteNotifierPort`, constant `NOTE_NOTIFIER_PORT_TOKEN` |
| `application/services/`: `assert-note-exists.service.ts` | class `AssertNoteExistsService` |
| `infrastructure/{persistence,api}/*/repositories/`: `note-read-mikro-orm.repository.ts` | class `NoteReadMikroOrmRepository` |
| `infrastructure/persistence/*/entities/`: `note.entity.ts` | `NoteEntity`, a class or a constant (`defineEntity` of MikroORM returns a value) |
| `mappers/` of `infrastructure` and `transport`: `note-rest.mapper.ts` | class `NoteRestMapper` |
| Other kinds of `infrastructure`: `.adapter.ts`, `.publisher.ts`, `.cache.ts`, `.storage.ts`, `.mailer.ts` | class `{Name}` with the suffix: `NoteCache` |
| Other kinds of `transport`: `.controller.ts`, `.resolver.ts`, `.router.ts`, `.registry.ts`, `.tool.ts`, `.consumer.ts`, `.job.ts`, `.cli.ts`, `.guard.ts`, `.strategy.ts`, `.exception-filter.ts` | class `{Name}` with the suffix: `NoteCreateTool`, `NotesExceptionFilter` |
| `transport/{mcp,trpc}/schemas/`: `note-create.schema.ts` | constant `noteCreateSchema` |
| `notes.module.ts`, directly in a context, in `src/shared/` or in the `src/` of a library | class `NotesModule` |

- Reason: a name is found from its file and the other way round, and other rules read the names (`builder-builds-aggregate` recognizes a view model by its suffix).
- The kind is read from the path: `.repository.ts` is a contract in `domain/` and a class in `infrastructure/`.
- A second exported class is an error, as in DDD-37 and DDD-39. Any other declaration of the file stays allowed, except exported literal constants (DDD-15).
- An interface, type, constant or token of the table is required. A class is not: as in DDD-37, only the name of the exported ones is checked. The entity is required, as a class or as a constant.
- Tokens of an application end in `_TOKEN`, so where they are used they are not confused with the class or the type. A token is a `Symbol` with its own name as a literal text, so an error of the container says which provider is missing. The tokens that the kits export (`COMMAND_BUS`, `LOGGER`) keep their names.

  ```ts
  // domain/repositories/note-read/note-read.repository.ts
  export const NOTE_READ_REPOSITORY_TOKEN = Symbol('NOTE_READ_REPOSITORY_TOKEN');

  export type INoteReadRepository = IReadRepository<NoteIdValueObject, NoteViewModel>;
  ```

- With `layout: 'library'` a missing token is not an error: `IReadRepository` of ddd-kit is a base type that nobody injects. A token with the expected name still has to be a `Symbol` with that text.
- In a library with `presentation`, repositories and mappers of `infrastructure/api/{protocol}/` follow the table. Entities do not, in `api/` (DDD-22) or in `local-storage` and `indexed-db`: there is no ORM, and they describe the shape of a message or of a stored record.
- Not decided: `.enum.ts`, `.graphql-enum.ts`, `.decorator.ts`, `.interface.ts` and the names inside a decorator. The kinds of `presentation/` are in DDD-28.
- Rejected: one decision for each kind (every one would be a release that makes the projects rename again).
- Decided 2026-12-25 (issue #89).

### DDD-41. The table of a MikroORM entity comes from its name

- In `infrastructure/persistence/mikro-orm/entities/`, the `name` given to `defineEntity` is a literal text equal to the exported constant, and `tableName` is not written: `order-line.entity.ts` has the entity `OrderLineEntity` and the table `order_line`.

  ```ts
  // order-line.entity.ts
  export const OrderLineEntity = defineEntity({
    name: 'OrderLineEntity',
    properties: { /* ... */ },
  });
  ```

- Reason: both were texts written by hand, and the types accept a typo in either of them. `name` stays because a constant cannot read its own name while it is defined; the table can be derived.
- **It needs a naming strategy in the configuration of MikroORM.** Without it, the table is `order_line_entity`. The lint reads one file, so it cannot check this:

  ```ts
  class EntityNamingStrategy extends UnderscoreNamingStrategy {
    classToTableName(entityName: string, tableName?: string): string {
      return tableName ?? super.classToTableName(entityName.replace(/Entity$/, ''));
    }
  }
  ```

- **Renaming an entity renames its table.** `db:migration:check` finds it, but the migration must rename the table (`alter table "notes" rename to "note"`). Dropping it and creating another one loses its rows.
- Tables are singular, because a plural needs the rules of English (`category` and `categories`, `person` and `people`). house-radar already does it.
- `order` and `user` are reserved words of PostgreSQL. MikroORM quotes them, but a query written by hand must do it too.
- A table that cannot be renamed, such as an inherited one, writes its `tableName` after an `eslint-disable-next-line jsisques/entity-names` that gives the reason. The naming strategy respects it.
- Only the `defineEntity` imported from `@mikro-orm/*` is checked: not classes with `@Entity()`, nor entities of other technologies. `layout: 'library'` is not affected: the interior of its layers is free (DDD-31).
- Rejected: writing `tableName` and checking it against the file (it repeats something that can be derived, only to check that it is repeated well), and checking only its `snake_case` form (`ntoes` is valid `snake_case`).
- Decided 2026-12-25 (issue #92).

### DDD-12. Projections and event store (deferred)

- Their design belongs to the kits, not to this package: see `../kits/README.md` (outside this repo).
- Lint rules for them (folders, naming, imports) are defined once the kit design exists.
- The outbox and the inbox are no longer pending: the kits have them, and the contracts they carry follow DDD-38.
