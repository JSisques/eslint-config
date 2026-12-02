# @jsisques/eslint-config — Design notes

Living definition of the shared ESLint config. Everything is decided here before any code is written.

## Goal

A deterministic check that enforces my own conventions in every TypeScript project, so compliance never depends on a human or an AI reading documentation.

## Decisions

### D1. ESLint, not SonarQube

- The conventions are my own; no tool ships them, so they must be written as rules.
- SonarQube Quality Profiles only toggle existing rules; a new rule requires a Java plugin.
- ESLint already provides the engine (parsing, editor integration, CI, pre-commit).
- Feedback arrives in the editor and in pre-commit, before the PR. An AI agent can run `eslint`, read the error, and fix it.
- SonarQube may be reconsidered later only as a separate service for generic metrics (bugs, duplication, coverage).

### D2. Distribution

- One npm package, `@jsisques/eslint-config`, exporting ESLint 9 flat config arrays.
- Renovate opens a PR in each consuming project for every new version; that PR's CI shows what breaks before merge.

### D3. Layered entry points

| Entry point | Contents | Includes base |
|---|---|---|
| `@jsisques/eslint-config` | Base: TypeScript only | — |
| `@jsisques/eslint-config/ddd` | DDD conventions only | No |
| `@jsisques/eslint-config/nestjs` | NestJS rules | Yes |
| `@jsisques/eslint-config/react` | React and hooks rules | Yes |
| `@jsisques/eslint-config/nextjs` | Next.js rules | Yes (through `react`) |
| `@jsisques/eslint-config/astro` | Astro rules; composes with `react` for React islands | Yes |

DDD is a way of working, not a framework, so it composes with any framework entry point:

```js
import nestjs, { ddd } from '@jsisques/eslint-config/nestjs';

export default [...nestjs, ...ddd()];
```

Each framework entry point re-exports `ddd` already configured for it; projects without a framework call `ddd({ drivingLayer })` from `@jsisques/eslint-config/ddd` (DDD-22).

Framework-specific plugins are optional `peerDependencies`, so a NestJS project installs nothing from React.

Trade-off accepted: one package means one version. A rule that becomes `error` in `react` bumps the major for NestJS-only consumers too.

### D4. Versioning (release-please)

| Change | Commit type | Bump |
|---|---|---|
| New rule as `warn` | `feat:` | minor |
| Existing rule promoted to `error` | `feat!:` | major |
| Rule fixed without becoming stricter | `fix:` | patch |
| Third-party preset enabled, or plugin upgrade with stricter rules | `feat!:` | major |

Third-party presets keep their upstream severities; the `warn`-first rollout applies only to my own rules (REACT-6, decided 2026-12-02).

### D5. Published to public npm

- The config holds no secrets, so it is published to the public npm registry as `@jsisques/eslint-config`.
- Rejected: GitHub Packages. Its npm registry requires a token even to install public packages, so every project, its CI and Renovate would need one.
- Prerequisite: an npm user or organisation named `jsisques` must own the `@jsisques` scope.
- Decided 2026-11-28.

### D6. Where consuming projects run ESLint

- Pre-commit (Husky + `lint-staged`): ESLint on staged files only. Fast editor-like feedback, but blind to structure errors: a commit that only deletes a file (for example a required `.handler.spec.ts`, DDD-6) passes no file to ESLint, so nothing runs.
- CI: `eslint .` on the whole project, as a required status check on the default branch. This is the authoritative check; local hooks can be skipped (`git push --no-verify`) or never installed.
- No `pre-push` hook: with CI as the authoritative full check, it would only add time to every push.
- Decided 2026-11-28.

## Open questions

- [x] Q1. Exact DDD folder structure (layers, module layout, naming): [ddd.md](./ddd.md). NestJS-specific rules: [nestjs.md](./nestjs.md).
- [x] Q2. Does `ddd` apply identically to frontend and backend, or does it need options? DDD-22 in [ddd.md](./ddd.md): `ddd({ drivingLayer })` factory, re-exported preconfigured by each framework entry point; `drivingLayer` also selects the `persistence/{protocol}` list.
- [x] Q3. Full list of conventions per entry point and the tool that enforces each: [rules.md](./rules.md). Server code in frontend frameworks (Q9) and `.astro` stories (Q10) are deferred.
- [x] Q4. Publish target: public npm (D5).
- [x] Q5. Pre-commit and CI setup in consuming projects (D6).
- [x] Q6. React conventions for the `react` entry point: [react.md](./react.md) (REACT-2, REACT-6; the presentation structure rules moved to DDD-27 to DDD-30 so `astro` shares them). Next.js: [nextjs.md](./nextjs.md) (NEXT-1, NEXT-2; server code deferred to Q9).
- [x] Q7. Type-only view model imports between contexts (DDD-25): `@typescript-eslint/no-restricted-imports` with `allowTypeImports`, generated per (context, target) pair; custom rule only as fallback. Pending: spike with relative paths and aliases (implementation phase).
- [x] Q8. `astro` entry point: [astro.md](./astro.md) (ASTRO-1 to ASTRO-6). Endpoints and actions go with Q9; stories with Q10.
- [ ] Q9. Server code in frontend frameworks: are Next.js route handlers (`app/**/route.ts`) and server actions (`'use server'`), and Astro endpoints (`src/pages/**/*.ts`) and actions, allowed, and if so, where do they live? Deferred (2026-12-02).
- [ ] Q10. Stories for `.astro` artifacts: research Storybook support for Astro before requiring them (ASTRO-4). Deferred (2026-12-02). Options considered: forbid both (the backend is the only server), or allow them as thin delegates to `application`.

## Research notes

- `eslint-plugin-project-structure` (checked 2026-11-28, [README](https://github.com/Igorkowalski94/eslint-plugin-project-structure)):
  - `folder-structure` can require sibling files when one exists — candidate for "spec + command + handler together".
  - `file-composition` can restrict `*.consts.ts` to variables only. Not yet confirmed whether it can forbid constants elsewhere.
  - `independent-modules` restricts imports between folders — candidate to replace `eslint-plugin-boundaries`.
  - Confirmed by a spike on 2026-11-28, including forbidding exported constants outside constants files: see [rules.md](./rules.md#spike-results-2026-11-28). `eslint-plugin-boundaries` is not needed.
