# Rule catalog

Status: implemented (2026-12-02, first drafted 2026-11-28). Maps every decision to its entry point and to the tool that enforces it. Answers README Q3.

Tool legend:

- **config**: an existing ESLint rule, configuration only.
- **ps/folder**, **ps/modules**, **ps/composition**: `eslint-plugin-project-structure` rules `folder-structure`, `independent-modules`, `file-composition`.
- **custom**: a rule written inside this package.

Every entry point is a factory accepting `{ severity: 'error' | 'warn' }` (default `'error'`, issue #28): the flag controls only the severities this package sets itself; upstream presets keep theirs.

## base (`@jsisques/eslint-config`)

| Decision | Rule | Tool |
|---|---|---|
| DDD-13 | Interface names start with `I` | config: `@typescript-eslint/naming-convention` |
| DDD-13 | Object-shaped `type` aliases forbidden; use `interface` | config: `@typescript-eslint/consistent-type-definitions` (`interface`) |

## ddd (`@jsisques/eslint-config/ddd`)

### Structure

| Decision | Rule | Tool |
|---|---|---|
| DDD-2 | One folder per artifact: `{kind}/{name}/{name}.{kind}.ts` | ps/folder |
| DDD-1 | Value objects use `.vo.ts` | ps/folder |
| DDD-3 | Grouping folders only from the closed list (`services/read\|write`, `events/field-changed`) | ps/folder |
| DDD-6 | Command folder has `.command`, `.input`, `.handler`, `.result`, `.handler.spec` | ps/folder (required siblings) |
| DDD-6b | Query folder has `.query`, `.input`, `.handler`, `.handler.spec`; no `.result` | ps/folder |
| DDD-7, DDD-9 | Spec required per kind (table) | ps/folder |
| DDD-19 | `{entity}-{action}` names of commands, queries, request DTOs, MCP tools and the schemas of MCP and tRPC; the entity is a folder of `domain/aggregates/` or `domain/view-models/` of the same context, or any when it has none | ps/folder, tree generated per context |
| DDD-20 | DTO names include protocol and `.request` / `.response`; no grouping under `dtos/`; `mcp/` and `trpc/` only have responses | ps/folder |
| DDD-21 | Technology / protocol folders from closed lists; `transport/shared/` kinds limited; `apis/{provider}` kebab-case | ps/folder |
| DDD-21 | `infrastructure/contexts/{target}/`: target exists and is not the own context | ps/folder, tree generated per context (confirmed by spike) |
| DDD-23 | Contexts in `src/contexts/` | ps/folder |
| DDD-24 | Outside contexts only `src/shared/` and `src/core/` | ps/folder |
| DDD-38 | `application/integration-events/{name}/{name}.integration-event.ts`, no spec; a later version in `{name}-v{n}/` | ps/folder |
| DDD-26 | Builder folder has `.builder`, `-builder.factory`, `.builder.spec` | ps/folder |

### Imports

| Decision | Rule | Tool |
|---|---|---|
| DDD-14 | Layer matrix (onion; outer layers never import each other) | ps/modules |
| DDD-18 | Read side never imports `-write.repository`; write side never imports `-read.repository` or `queries/` | ps/modules |
| DDD-18 | Write side never imports the query bus | `nestjs`: config `no-restricted-imports` (`QueryBus` from `@nestjs/cqrs`, `QUERY_BUS` from `@jsisques/nestjs-kit/cqrs`); ps/modules cannot see named imports from a package |
| DDD-24 | `core` and `shared` never import contexts; `domain` never imports `core`; composition roots exempt | ps/modules |
| DDD-25 | Only `infrastructure/contexts/{target}/` imports another context, limited files, view models type-only | ps/modules + `@typescript-eslint/no-restricted-imports` (`allowTypeImports`, generated per pair; confirmed with relative paths and aliases, 2026-12-02) |
| DDD-38 | An integration event contract imports nothing of the application, only packages | ps/modules |
| DDD-25, DDD-38 | `transport/{messaging technology}/consumers/` of a context also imports `application/integration-events/` of any context | ps/modules |

### File contents

| Decision | Rule | Tool |
|---|---|---|
| DDD-6, DDD-17 | `.command` / `.query`: one data-only class (properties and constructor), local variables allowed in the constructor of a command; `.input`: one interface or type; `.result`: one interface; `.handler`: one class named after the file, local variables allowed in its methods | ps/composition |
| DDD-17 | `.handler` has an `execute` method | not enforced by ps/composition (it cannot require a method name); covered indirectly by DDD-5 for queries and NEST-1 for NestJS command handlers |
| DDD-15 | Exported literal constants only in `.constants.ts`, exactly one per file, named after the file; at most one exported type next to it | ps/composition (confirmed by spike) |
| DDD-15 | In concrete classes of `domain/value-objects/**/*.vo.ts`, the limits in the options of `super(...)` are `static readonly` members of the same class; `0`, `1`, texts, booleans, regular expressions, the `values` of a closed set and the `version` of a UUID are not checked | custom: `jsisques/value-object-limits` |
| DDD-4 | The interface of the `*.result.ts` of a command has a member `id` or `ids`; not checked when it extends another interface | custom: `jsisques/command-result-minimal` |
| DDD-4 | The `*.result.ts` of a command imports nothing from an `.aggregate`, `.view-model` or `.vo` module and no name that ends in `ValueObject` | custom: `jsisques/command-result-minimal` |
| DDD-5 | Query handlers declare `execute` as returning `PaginatedResult<...>` or `Promise<PaginatedResult<...>>` (by type name); a missing annotation is reported, since no type information is used | custom: `jsisques/query-handler-returns-paginated-result` |
| DDD-5 | No `services/read/assert-*` | ps/folder |
| DDD-8, DDD-9 | Props constructor (single interface-typed object) for props kinds | custom: `jsisques/props-constructor` |
| DDD-8, DDD-9 | Value object constructor: one typed parameter, the value itself or an interface-typed object of several values; a props interface of one member declared in the same file is reported (an imported or extending one cannot be counted) | custom: `jsisques/value-object-constructor` |
| DDD-11 | No `Date.now()` / argument-less `new Date()` in `domain` | config: `no-restricted-syntax` |
| DDD-26 | The exported class of `domain/builders/**/*.builder.ts` is `{Name}Builder`, named after the file | ps/composition |
| DDD-26 | No class of a `domain/builders/**/*.builder.ts` has constructor parameters | custom: `jsisques/builder-constructor` |
| DDD-26 | A `domain/builders/**/*-builder.factory.ts` exports the class `{Name}BuilderFactory`, the type or interface `I{Name}BuilderFactory` and the constant `{NAME}_BUILDER_FACTORY_TOKEN`, a `Symbol` with its own name as a literal text, and nothing else; the class has no instance properties and no constructor parameters, and `create()` only returns `new {Name}Builder()` | custom: `jsisques/builder-factory` |
| DDD-26 | No constructor parameter and no `@Inject()` property typed `*Builder` anywhere in `src/` | custom: `jsisques/no-injected-builder` |
| DDD-26 | `builders/` only builds aggregates: no member of a `*.builder.ts` returns a `*ViewModel` (annotated members only) | custom: `jsisques/builder-builds-aggregate` |
| DDD-26 | No `new` on an aggregate outside `*.builder.ts`, specs included; an aggregate is a binding imported from a `.aggregate` module, or the class of an aggregate file | custom: `jsisques/aggregate-built-by-builder` |
| DDD-33 | No static methods, accessors or function properties in `domain/aggregates/**/*.aggregate.ts` | custom: `jsisques/no-static-aggregate-methods` |
| DDD-34 | Concrete exported classes of `domain/value-objects/**/*.vo.ts` that extend another declare `declare protected readonly brand: typeof {Name}` | custom: `jsisques/value-object-brand` |
| DDD-35 | Each field of a `*.command.ts` has a written type made of value objects: types imported from a `.vo` module or from a package, alone, in arrays or in unions with `null` or `undefined` | custom: `jsisques/command-value-objects` |
| DDD-35 | The `*.input.ts` of a command imports nothing from a `.vo` module and no name that ends in `ValueObject` | custom: `jsisques/command-input-plain-values` |
| DDD-36 | The only instance property of a `domain/events/**/*.event.ts` is `data`, `readonly` and with a written type; no parameter properties | custom: `jsisques/event-data` |
| DDD-36 | The exported class of `domain/events/**/*.event.ts` is `{Name}Event`, named after the file | ps/composition |
| DDD-36 | The exported class of a `*.event.ts`, unless it is abstract, declares `static readonly EVENT_NAME` with a literal text in `UPPER_SNAKE_CASE` | custom: `jsisques/event-name` |
| DDD-36 | A `*.event.ts` imports nothing from a `.vo` module and no name that ends in `ValueObject` | custom: `jsisques/event-plain-data` |
| DDD-36 | The value of an `aggregateType` property is `{Class}.name` in a `*.aggregate.ts`, with a class of that file, and `props.aggregateType` in a `*.event.ts` | custom: `jsisques/aggregate-type-from-class` |
| DDD-37 | The exported class of `domain/aggregates/**/*.aggregate.ts` is `{Name}Aggregate`, named after the file | ps/composition |
| DDD-37 | The only interface or type declared in a `domain/aggregates/**/*.aggregate.ts` is `I{Name}Props`, named after the file; not with layout `library` | custom: `jsisques/aggregate-props-only` |
| DDD-39 | The exported class of `domain/value-objects/**/*.vo.ts` is `{Name}ValueObject`, named after the file | ps/composition |
| DDD-40 | The exported class of the other kinds is `{Name}` plus its suffix, named after the file (table in DDD-40) | ps/composition |
| DDD-40 | Primitives, repository and port contracts, persistence entities and the schemas of MCP and tRPC export the declaration named after the file | custom: `jsisques/named-export` (ps/composition cannot require an export) |
| DDD-40 | `domain/repositories/**/*.repository.ts` and `application/ports/**/*.port.ts` export `{NAME}_TOKEN`, a `Symbol` with its own name as text; with layout `library` it may be missing | custom: `jsisques/injection-token` |
| DDD-38 | A `*.integration-event.ts` exports at most one constant `{name}Contract` and one type `{Name}Payload`, and nothing else | ps/composition |
| DDD-38 | The contract has exactly `name`, `version` and `payload`; `version` is a literal integer that matches the `-v{n}` of the folder (1 without it), and `name` a literal text that matches the rest; the file is named after its folder, which ps/folder cannot check with a version | custom: `jsisques/integration-event-contract` |
| DDD-19 | The `name` property of a `transport/mcp/tools/*/*.tool.ts` is a literal text, the same as its folder | custom: `jsisques/mcp-tool-name` |
| DDD-19 | The first argument of `@InputType` in a `transport/graphql/dtos/*-request/*.request.dto.ts` is the literal text `{Entity}{Action}Input`, taken from the file | custom: `jsisques/graphql-input-name` |
| DDD-41 | In `infrastructure/persistence/mikro-orm/entities/**/*.entity.ts`, the `name` given to `defineEntity` of `@mikro-orm/*` is a literal text equal to the exported constant (fixable), and `tableName` is not written. It needs a naming strategy in the application, which is not checked | custom: `jsisques/entity-names` |
| DDD-20 | A `*.response.dto.ts` exports one class `{Name}ResponseDto`; a `*.request.dto.ts`, one class `{Name}RequestDto` or one schema `{name}RequestSchema`; nothing else in the file | ps/composition |
| DDD-20 | The exported class of `transport/mcp/tools/**/*.tool.ts` declares `serializeResult` | custom: `jsisques/mcp-tool-serialize-result` |
| DDD-20 | In `transport/*/mappers/**/*.mapper.ts`, a method whose return type ends in `ResponseDto` returns an object literal, without a spread | custom: `jsisques/mapper-writes-each-field` |
| DDD-22 | `ddd({ drivingLayer })` factory builds the ps options and sets `settings.jsisques.drivingLayer` for custom rules; parameter required. `presentation` throws unless `layout` is `'library'`, so the DDD-22 to DDD-30 rows below with `api` or `presentation` only apply to a library | factory (config build time) |
| DDD-22 | With `api` including `graphql`: one export per `.graphql-query`, `.graphql-mutation`, `.graphql-fragment` and `.graphql-response` file, named after the file | ps/composition |
| DDD-22 | With `api` including `rest`: a `.rest-response` file exports one interface `I{Name}RestResponse` | ps/composition |
| DDD-22 | With `api` including `graphql`: no `gql` outside `api/graphql/{queries,mutations,fragments}/` (`transport/` exempt); matches the name `gql` only, not aliases or other tags | custom: `jsisques/no-inline-graphql` |
| DDD-28 | A `.tsx` or `.ts` presentation main file exports one component, screen, layout, provider, hook or store named after the file, besides types and interfaces; specs and stories are not checked | ps/composition |
| DDD-29 | Only `presentation/hooks` and `presentation/stores` import `application` | ps/independent-modules |
| DDD-30 | Import direction between presentation kinds; nothing in `presentation` imports `screens`, except the spec and the story of each screen, which import their own | ps/independent-modules |
| DDD-31 | `ddd({ layout: 'library' })`: layers directly in `src/`, no `contexts`, `shared` or `core`; same layer trees, import onion and content rules | factory (config build time), ps/folder, ps/independent-modules |
| DDD-31 | `drivingLayer` accepts several driving layers: one folder each, they never import each other | factory (config build time), ps/folder, ps/independent-modules |
| DDD-32 | No `../` in imports and exports inside `src/`, specs included; not with layout `library` | custom: `jsisques/no-parent-imports` |

## nestjs (`@jsisques/eslint-config/nestjs`)

| Decision | Rule | Tool |
|---|---|---|
| NEST-1 | Command handlers: `@CommandHandler` + `ICommandHandler`; query handlers: `@QueryHandler` + `IQueryHandler<Q, PaginatedResult<...>>`, or `IQueryHandler<Q>` when it comes from ddd-kit | custom: `jsisques/cqrs-handler-wiring` |
| NEST-2 | No `@nestjs/*` in `domain` | config: `no-restricted-imports` (files override) |
| NEST-3 | Routes of `transport/rest/controllers/**/*.controller.ts` declare a `*RestResponseDto`, an array of it, `void` or `StreamableFile`, alone or inside `Promise` or `Observable` | custom: `jsisques/transport-response-dto` |
| NEST-4 | In `src/**/*.module.ts`, `imports`, `controllers`, `providers` and `exports` of `@Module` only have spreads of constants of the same file, not exported, declared with an array and with a name of the closed list | custom: `jsisques/module-constants` |
| DDD-22 | Re-exports `ddd()` preconfigured with `drivingLayer: 'transport'` | factory |

## contexts (exported by `react`, `nextjs` and `astro`)

| Decision | Rule | Tool |
|---|---|---|
| CTX-1 | `contexts()` builds the ps options from `src/contexts/*`; none of the rules of `ddd` that need layers | factory (config build time) |
| CTX-2 | `src/` only has `contexts`, `shared`, `core`, the routing folder and files; closed list of folders in each context and in `shared` | ps/folder |
| CTX-3 | Imports between folders, own context or `shared`; no other context, also with `import type`; `core` only imports `core`; a spec or a story also imports its own main file | ps/independent-modules |
| CTX-4 | Spec, or spec and story, next to each main file, chosen by its folder and extension | ps/folder (required siblings) |
| CTX-5 | Main file suffix per folder, and one export named after the file, besides types and interfaces; specs, stories, `.astro` files and the main files of `api/` are not checked | ps/folder, ps/composition |
| CTX-6 | `api/{technology}` closed list (`graphql`, `rest`, `grpc-web`, `websocket`, `trpc`); one GraphQL document per file, named after it; only the main files of `api/` import documents | ps/folder, ps/composition, ps/independent-modules |
| CTX-6 | No `gql` outside `api/graphql/{queries,mutations,fragments}/` | custom: `jsisques/no-inline-graphql` |
| DDD-32 | No `../` in imports and exports inside `src/` | custom: `jsisques/no-parent-imports` |

## react / nextjs

| Decision | Rule | Tool |
|---|---|---|
| CTX-1 | `react` and `nextjs` export `contexts()` | factory |
| REACT-2 | Required spec (and story for components, screens, layouts) next to `.tsx` main files | enforced by `contexts()` (CTX-4) |
| REACT-6 | `react` (recommended + jsx-runtime) and `jsx-a11y` (recommended) on `.jsx`/`.tsx`; `react-hooks` (`rules-of-hooks`, `exhaustive-deps`) on all JS/TS files | third-party presets, wrapped with `fixupConfigRules` (`@eslint/compat`) for ESLint 10 |
| NEXT-1 | `src/app/` files only import screens and layouts, plus their own files and packages | ps/independent-modules, added by the `contexts()` of `nextjs` (it also allows `src/app/` in the folder structure) |
| NEXT-2 | `@next/eslint-plugin-next` recommended + core-web-vitals | third-party preset |

## astro (`@jsisques/eslint-config/astro`)

| Decision | Rule | Tool |
|---|---|---|
| ASTRO-1 | Independent of `react`; composes as `[...astro(), ...react()]` without plugin redefinition errors | entry point (confirmed 2026-12-02: astro's a11y rules live under `astro/jsx-a11y/*`, and base is scoped to JS/TS files so it never overrides the `.astro` parser) |
| ASTRO-2 | Exports `contexts()` | factory |
| ASTRO-3 | Structure from `contexts()` (CTX-2 to CTX-6), `.astro` allowed as component format | ps/folder and ps/independent-modules on `.astro` files, without setting a parser |
| ASTRO-4 | Required `.spec.ts` next to `.astro` components, screens and layouts | enforced by `contexts()` (CTX-4) |
| ASTRO-5 | `.astro` files in `src/pages/` only import screens and layouts; `.md`/`.mdx` allowed; endpoints (`.ts`) not restricted until Q9 | ps/independent-modules, added by the `contexts()` of `astro` (it also allows `src/pages/` in the folder structure) |
| ASTRO-6 | `eslint-plugin-astro` recommended + jsx-a11y-recommended, scoped to `.astro` files | third-party presets |
| — | Base rules on `.astro` frontmatter | not applied: base is scoped to JS/TS files (known limit) |

## Spike results (2026-11-28)

Throwaway project linted with ESLint 9.39.5, typescript-eslint 8.74.0 and eslint-plugin-project-structure 3.14.6, with good and bad fixtures for each case. Valid fixtures produced no errors; each violation below was reported.

| Case | Decision | Result |
|---|---|---|
| Command folder missing `.handler.spec.ts` | DDD-6 | ✅ `folder-structure` `enforceExistence` on the folder. Reported on the remaining files, so a commit that only deletes the spec is still caught by `eslint .` in CI (D6). |
| File name not matching its folder (`plant-update/plant-rename.command.ts`) | DDD-2 | ✅ `enforceExistence` with `{node-name}` |
| Grouping folder outside the list (`services/misc/`) | DDD-3 | ✅ `folder-structure` (`(read\|write)`) |
| Unknown kind folder (`domain/repositories/` missing from the spike tree) | DDD-2 | ✅ every folder not in the tree is reported |
| `.value-object.ts` | DDD-1 | ✅ `folder-structure` |
| Command class with a method | DDD-17 | ✅ `file-composition`: methods count as nested `function`; allowing only `propertyDefinition` makes the class data-only |
| Class / interface / constant named after the file | DDD-6, DDD-15 | ✅ `file-composition` `format: '{FileName}Command'` etc. with `filenamePartsToRemove: '.command'` (without it, `{FileName}` keeps `.command`) |
| `domain` importing `infrastructure` | DDD-14 | ✅ `independent-modules` |
| `transport` importing `infrastructure` | DDD-14 | ✅ |
| Read service importing `-write.repository` | DDD-18 | ✅ inner pattern `[own domain, '!**/*-write.repository.ts']` |
| `application` importing another context | DDD-25 | ✅ |
| Adapter importing the target's aggregate | DDD-25 | ✅ |
| Adapter `contexts/qr/` importing the `spaces` context | DDD-25 | ✅ because the config reads `src/contexts/*` at build time and generates one module per (context, target) pair |
| Composition root importing another context | DDD-24 | ✅ when limited to `src/contexts/{own}/**` |
| Exported constant inside a `.vo.ts`; private constant allowed | DDD-15 | ✅ `file-composition` `fileExport` |
| Two constants in one `.constants.ts` | DDD-15 | ✅ `rootSelectorsLimits` |
| `['active', 'archived'] as const` counts as a constant | DDD-15 | ✅ it is a `variable` |
| Call result (`z.object(...)`) in a `.constants.ts` | DDD-15 | ✅ it is a `variableExpression`, rejected |
| Closed value set plus its derived type in one `.constants.ts` | DDD-15 | ✅ `type` allowed with `rootSelectorsLimits` 1; a second type or an interface is rejected |
| `.constants.ts` with a type but no constant | DDD-15 | ❌ `rootSelectorsLimits` is a maximum only; it cannot require the constant |
| View model imported with `import type` only | DDD-25 | ❌ `independent-modules` does not distinguish type-only imports: a value import of the view model also passes. Covered by `@typescript-eslint/no-restricted-imports` + `allowTypeImports` (to be confirmed by a spike, Q7). |
| Adapter to its own context (`plants/infrastructure/contexts/plants/`) | DDD-21 | ✅ when the folder tree is generated per context, with the target folder limited to `(qr\|spaces)` (every other existing context). With a generic `{kebab-case}` name it passed. |
| Adapter to a context that does not exist (`contexts/qrr/`) | DDD-21 | ✅ same generated tree |
| Adapter to another existing context (`contexts/spaces/`) | DDD-21 | ✅ accepted |

Consequences:

- The `ddd()` factory reads `src/contexts/*` when the config is built. Context names are therefore data for the generated rules, not hard-coded. Adding a context changes the generated rules on the next lint run; no cache issue for `eslint .` in CI.
- The same build-time reading generates the folder tree per context, which is how DDD-21's "target exists and is not the own context" is enforced without a custom rule.
- Rows marked `custom` for the type-only check stay custom; the rest of `ps/*` rows are confirmed for the cases tested.

## Open issues

- `independent-modules` resolves paths from the folder that holds its `node_modules`, and turns off its tsconfig detection when `pathAliases` is given. The factory therefore passes a `baseUrl` relative to that folder and copies the project's tsconfig `paths` (implementation, 2026-12-02).
- `independent-modules` checks that a relative import exists on disk as written, so the NodeNext/Node16 form `./a.js` for `./a.ts` was "Cannot find module" (#23). `ddd()` patches `independent-modules` on the package's own `projectStructurePlugin` (once, in place) so it rewrites a relative `.js`/`.jsx`/`.mjs`/`.cjs` specifier in imports, re-exports, `import()` and `require()` to its `.ts`/`.tsx`/`.mts`/`.cts` source before the check, only when the emitted file does not exist. Patching in place keeps the plugin object identical, so a config that also registers `projectStructurePlugin` never gets "Cannot redefine plugin"; any other use of that object in the same process gets the same resolution. Path-alias imports with an emitted extension are not rewritten (implementation, 2026-12-10).
- The plugin changes a name with digits when it reads it from a file. `file-composition` asked `plan-3d.builder.ts` to export `Plan-3dBuilder`, which is not a valid name, and `folder-structure` read the folder `plan-3d` as `plan-3-d`, so it asked for files with that other name. `ddd()` patches both rules in place, like `independent-modules`: the files keep the name of their folder, the class is `Plan3dBuilder` and a constant is `PLAN_3D`, as in the injection tokens (DDD-40). The plugin asked for `PLAN_3_D`. A name that starts with a digit still has no valid class name.
  - Any other use of that plugin object in the same process is patched too: `file-composition` writes those names in the `{FileName}`, `{fileName}` and `{FILE_NAME}` of your own formats; in a path with digits in a folder, `folder-structure` no longer splits them in the `{folder-name}` and `{node-name}` of the rules written directly in a `structure` array.
- DDD-18's "the write side never depends on the query bus" cannot be expressed with `independent-modules` (the bus is a named import from a package); `nestjs` covers it with `no-restricted-imports`.
- Every `ps/*` row now has fixture tests, including DDD-20 DTO names and the DDD-21 closed lists. A project with a single context omits `infrastructure/contexts/` entirely.
- DDD-20: the plugin cannot tie a DTO file name to its folder name minus `-request` / `-response`; both are checked against the same `{entity}[-{action}]-{protocol}` pattern instead.
- Assumptions made in implementation, not fixed by a decision: persistence kind folders are `entities/`, `mappers/` and `repositories/` (gardenia-api baseline); single-kind categories (messaging, cache, storage, mail, `apis/{provider}`, `infrastructure/contexts/{target}`, `transport/cli`) hold artifact folders directly; other transport kinds use kind folders (`controllers/`, `resolvers/`, `routers/`, `enums/`, `registries/`, `tools/`, `schemas/`, `consumers/`, `jobs/`); `websocket` and `sse` only allow `mappers/` until their kinds are decided; constants folders are allowed in every layer, and only under `transport/shared/` in transport.
- Severity follows the `severity` option (issue #28): each of our own rules ships as `error` by default and can be downgraded to `warn` per project; upstream presets keep their severities.
