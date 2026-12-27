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

Each framework entry point includes the base config. The structure rules are optional and apart: `ddd()` for a backend with DDD, already configured in `nestjs`, and `contexts()` for a frontend, in `react`, `nextjs` and `astro`.

| Entry point | Contents | Extra packages |
|---|---|---|
| `@jsisques/eslint-config` | typescript-eslint `recommended`, interfaces prefixed with `I`, no object-shaped `type` aliases | none |
| `@jsisques/eslint-config/ddd` | DDD folder structure, imports, file contents and custom rules | none |
| `@jsisques/eslint-config/nestjs` | base, `@nestjs/cqrs` or `@jsisques/nestjs-kit/cqrs` handler wiring, response DTOs in REST routes, groups of a module as constants, no `@nestjs/*` in domain, no `QueryBus` or `QUERY_BUS` on the write side | none |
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
import react, { contexts } from '@jsisques/eslint-config/react';

export default [...react(), ...contexts()];
```

### Next.js

```sh
pnpm add -D eslint-plugin-react eslint-plugin-react-hooks eslint-plugin-jsx-a11y @next/eslint-plugin-next
```

```js
import nextjs, { contexts } from '@jsisques/eslint-config/nextjs';

export default [...nextjs(), ...contexts()];
```

The Next.js `contexts()` allows `src/app/` and limits it to importing screens and layouts.

### Astro

```sh
pnpm add -D eslint-plugin-astro eslint-plugin-jsx-a11y
```

```js
import astro, { contexts } from '@jsisques/eslint-config/astro';
// With React islands, also: import react from '@jsisques/eslint-config/react';

export default [...astro(), ...contexts()];
// With React islands: [...astro(), ...react(), ...contexts()]
```

The Astro `contexts()` allows `src/pages/` and limits `.astro` pages to importing screens and layouts. Base rules apply to JS and TS files, not to `.astro` frontmatter.

### Frontend structure

`react`, `nextjs` and `astro` export `contexts()`, which organises the frontend by contexts, without the layers of DDD:

```text
src/
  core/        technical: http client, languages, errors
  shared/      the same folders as a context, for what several contexts use
  contexts/
    notes/
      api/         graphql/  rest/  grpc-web/  websocket/  trpc/
      components/  screens/  layouts/  hooks/  stores/  providers/  schemas/  utils/  i18n/
```

- Every folder is optional and any other one is an error. Each artifact has its own folder, with its spec and, if it can be seen, its story.
- A context never imports another one. Only hooks and stores import `api/`, and only the routing imports a screen.
- `api/` can mix technologies. With GraphQL, each query, mutation and fragment has its own file, and `gql` is an error anywhere else.

See [docs/contexts.md](docs/contexts.md) for the imports, the required files and the names.

Upgrading from 3.1 or earlier: replace `ddd` with `contexts` in the import and in the config, remove the `api` option, and move the files to the new folders.

### Without a framework

```js
import base from '@jsisques/eslint-config';
import { ddd } from '@jsisques/eslint-config/ddd';

export default [...base(), ...ddd({ drivingLayer: 'transport' })];
```

`drivingLayer` is required. `'presentation'` is only for libraries; a frontend application uses `contexts()`.

### Libraries with layers in `src/`

A package that ships DDD building blocks keeps its layers directly in `src/` instead of in contexts:

```js
import base from '@jsisques/eslint-config';
import { ddd } from '@jsisques/eslint-config/ddd';

export default [...base(), ...ddd({ layout: 'library', drivingLayer: ['transport', 'presentation'] })];
```

`layout: 'library'` enforces only the layer skeleton: `src/{domain,application,infrastructure}/` plus the configured driving layers, and rejects `src/contexts/`, `src/shared/` and `src/core/`. Inside each layer the interior is free — any sub-folder and any file name — so a kit library can declare its own kind folders (`aggregate-root/`, `querying/`, `value-objects/`, `persistence/`, `messaging/`, …); the artifact conventions apply to applications, not to libraries. `drivingLayer` accepts one value or an array; driving layers never import each other. See [DDD-31](docs/ddd.md#ddd-31-libraries-keep-their-layers-directly-in-src).

Deliberate exceptions to the DDD-8 constructors — for example base-class constructors in a kit, like `constructor(value: string, options?: …)` — can be exempted from `props-constructor` and `value-object-constructor` with `propsRuleIgnores?: string | readonly string[]`, default `[]` (issue #31):

```js
export default [...base(), ...ddd({ layout: 'library', drivingLayer: 'transport', propsRuleIgnores: ['src/domain/**/base/**'] })];
```

The globs use the flat-config `ignores` syntax and are relative to the config root. They are merged into the `ignores` of the `@jsisques/ddd/props-constructors` and `@jsisques/ddd/value-object-constructors` entries only, so no other rule is affected.

## Using `ddd()` and `contexts()`

- Add `projectStructure.cache.json` to `.gitignore`: eslint-plugin-project-structure writes it in the project root.
- Context names are read from `src/contexts/` when the config is built, and so are, in `ddd()`, the aggregates and view models of each one, which start the names of its use cases ([DDD-19](docs/ddd.md#ddd-19-names-are-entity-action-everywhere)). After adding a context, an aggregate or a view model, restart the editor's ESLint server; `eslint .` in CI always sees the current folders.
- Declare a path alias for `src/` in `tsconfig.json`, such as `"paths": { "@/*": ["./src/*"] }`: inside `src/`, `../` is an error and only `./` is relative ([DDD-32](docs/ddd.md#ddd-32-modules-of-other-folders-are-imported-through-the-alias)). It does not apply to `layout: 'library'`.
- Path aliases are read from `tsconfig.json` `paths` in the project root.
- Run ESLint from the project root, or pass `root`, as in `ddd({ root })`.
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
