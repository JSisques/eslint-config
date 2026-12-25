# @jsisques/eslint-config

[![CI](https://github.com/JSisques/eslint-config/actions/workflows/ci.yml/badge.svg)](https://github.com/JSisques/eslint-config/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@jsisques/eslint-config)](https://www.npmjs.com/package/@jsisques/eslint-config)
[![License](https://img.shields.io/github/license/JSisques/eslint-config)](LICENSE)

Shared ESLint flat config that turns my TypeScript, DDD and framework conventions into lint rules, so editors, pre-commit hooks, CI and AI agents all get the same feedback.

## Quick start

Requires ESLint 10 and TypeScript.

```sh
pnpm add -D @jsisques/eslint-config eslint typescript
```

```js
// eslint.config.js
import base from '@jsisques/eslint-config';

export default [...base()];
```

## Entry points

Each framework entry point includes the base config and re-exports `ddd()` already configured for that framework. DDD is optional: add `...ddd()` only in projects organised in bounded contexts.

| Entry point | Contents | Extra packages |
|---|---|---|
| `@jsisques/eslint-config` | typescript-eslint `recommended`, interfaces prefixed with `I`, no object-shaped `type` aliases | none |
| `@jsisques/eslint-config/ddd` | DDD folder structure, imports, file contents and custom rules | none |
| `@jsisques/eslint-config/nestjs` | base, `@nestjs/cqrs` or `@jsisques/nestjs-kit/cqrs` handler wiring, no `@nestjs/*` in domain, no `QueryBus` or `QUERY_BUS` on the write side | none |
| `@jsisques/eslint-config/react` | base, `eslint-plugin-react` (`recommended`, `jsx-runtime`), `rules-of-hooks`, `exhaustive-deps`, `jsx-a11y` | `eslint-plugin-react eslint-plugin-react-hooks eslint-plugin-jsx-a11y` |
| `@jsisques/eslint-config/nextjs` | `react` plus `@next/eslint-plugin-next` (`recommended`, `core-web-vitals`) | the `react` ones plus `@next/eslint-plugin-next` |
| `@jsisques/eslint-config/astro` | base, `eslint-plugin-astro` (`recommended`, `jsx-a11y-recommended`) | `eslint-plugin-astro eslint-plugin-jsx-a11y` |

### NestJS

```js
import nestjs, { ddd } from '@jsisques/eslint-config/nestjs';

export default [...nestjs(), ...ddd()];
```

### React

```sh
pnpm add -D eslint-plugin-react eslint-plugin-react-hooks eslint-plugin-jsx-a11y
```

```js
import react, { ddd } from '@jsisques/eslint-config/react';

export default [...react(), ...ddd()];
```

### Next.js

```sh
pnpm add -D eslint-plugin-react eslint-plugin-react-hooks eslint-plugin-jsx-a11y @next/eslint-plugin-next
```

```js
import nextjs, { ddd } from '@jsisques/eslint-config/nextjs';

export default [...nextjs(), ...ddd()];
```

The Next.js `ddd()` allows `src/app/` and limits it to importing presentation screens and layouts.

### Astro

```sh
pnpm add -D eslint-plugin-astro eslint-plugin-jsx-a11y
```

```js
import astro, { ddd } from '@jsisques/eslint-config/astro';
// With React islands, also: import react from '@jsisques/eslint-config/react';

export default [...astro(), ...ddd()];
// With React islands: [...astro(), ...react(), ...ddd()]
```

The Astro `ddd()` allows `src/pages/` and limits `.astro` pages to importing presentation screens and layouts. Base rules apply to JS and TS files, not to `.astro` frontmatter.

### Frontend API protocols

The `react`, `nextjs` and `astro` `ddd()` keep the client of your own backend in `infrastructure/api/{protocol}/`. Declare the protocols the project uses, one or several of `graphql`, `rest`, `grpc-web` and `websocket`:

```js
export default [...react(), ...ddd({ api: ['graphql', 'rest'] })];
```

Only the declared folders are allowed. With `graphql`, each operation and shared fragment also needs its own file, and `gql` is an error anywhere else:

```
src/contexts/plants/infrastructure/api/graphql/
├── queries/plant-find-by-id/plant-find-by-id.graphql-query.ts       PLANT_FIND_BY_ID_QUERY
├── mutations/plant-create/plant-create.graphql-mutation.ts          PLANT_CREATE_MUTATION
├── fragments/plant-fields/plant-fields.graphql-fragment.ts          PLANT_FIELDS_FRAGMENT
├── responses/plant/plant.graphql-response.ts                        IPlantGraphqlResponse
├── mappers/
└── repositories/
```

With `rest`, `responses/plant/plant.rest-response.ts` exports `IPlantRestResponse`.

Without `api`, the four protocols are accepted and these file rules stay off. See [DDD-22](docs/ddd.md#ddd-22-ddd-in-frontend-projects).

### Without a framework

```js
import base from '@jsisques/eslint-config';
import { ddd } from '@jsisques/eslint-config/ddd';

export default [...base(), ...ddd({ drivingLayer: 'transport' })];
```

`drivingLayer` is required: `'transport'` for backends, `'presentation'` for frontends.

### Libraries with layers in `src/`

A package that ships DDD building blocks keeps its layers directly in `src/` instead of in contexts:

```js
import base from '@jsisques/eslint-config';
import { ddd } from '@jsisques/eslint-config/ddd';

export default [...base(), ...ddd({ layout: 'library', drivingLayer: ['transport', 'presentation'] })];
```

`layout: 'library'` enforces only the layer skeleton: `src/{domain,application,infrastructure}/` plus the configured driving layers, and rejects `src/contexts/`, `src/shared/` and `src/core/`. Inside each layer the interior is free — any sub-folder and any file name — so a kit library can declare its own kind folders (`aggregate-root/`, `querying/`, `value-objects/`, `persistence/`, `messaging/`, …); the artifact conventions apply to applications, not to libraries. `drivingLayer` accepts one value or an array, in any layout; driving layers never import each other. See [DDD-31](docs/ddd.md#ddd-31-libraries-keep-their-layers-directly-in-src).

Deliberate exceptions to the DDD-8 constructors — for example base-class constructors in a kit, like `constructor(value: string, options?: …)` — can be exempted from `props-constructor` and `value-object-constructor` with `propsRuleIgnores?: string | readonly string[]`, default `[]` (issue #31):

```js
export default [...base(), ...ddd({ layout: 'library', drivingLayer: 'transport', propsRuleIgnores: ['src/domain/**/base/**'] })];
```

The globs use the flat-config `ignores` syntax and are relative to the config root. They are merged into the `ignores` of the `@jsisques/ddd/props-constructors` and `@jsisques/ddd/value-object-constructors` entries only, so no other rule is affected.

## Using `ddd()`

- Add `projectStructure.cache.json` to `.gitignore`: eslint-plugin-project-structure writes it in the project root.
- Context names are read from `src/contexts/` when the config is built, and so are the aggregates and view models of each one, which start the names of its use cases ([DDD-19](docs/ddd.md#ddd-19-names-are-entity-action-everywhere)). After adding a context, an aggregate or a view model, restart the editor's ESLint server; `eslint .` in CI always sees the current folders.
- Declare a path alias for `src/` in `tsconfig.json`, such as `"paths": { "@/*": ["./src/*"] }`: inside `src/`, `../` is an error and only `./` is relative ([DDD-32](docs/ddd.md#ddd-32-modules-of-other-folders-are-imported-through-the-alias)). It does not apply to `layout: 'library'`.
- Path aliases are read from `tsconfig.json` `paths` in the project root.
- Run ESLint from the project root, or pass `ddd({ root })`.
- In a monorepo, set `root` to the app folder (`import.meta.dirname` in its `eslint.config.js`): packages are looked up in the app's `node_modules` and in the workspace root's.

## Severity

Rules written for this package report as `error` by default. Every entry point accepts `severity: 'warn'` to downgrade them to warnings:

```js
import base from '@jsisques/eslint-config';

export default [...base({ severity: 'warn' })];
```

The flag covers only severities this package sets itself; third-party presets keep their upstream severities. Versions follow Conventional Commits through release-please; see [D4](docs/README.md#d4-versioning-release-please).

## Documentation

The design decisions behind every rule are in [docs/](docs/README.md); [docs/rules.md](docs/rules.md) maps each decision to the rule that enforces it.

## Development

```sh
pnpm install
pnpm check
```

`pnpm check` runs the type check, the Vitest suite and the build.

## License

[MIT](LICENSE)
