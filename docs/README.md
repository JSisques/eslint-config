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

- One npm package, `@jsisques/eslint-config`, exporting ESLint flat config factories (revised for #28: arrays became factories `base(options?)`, `nestjs(options?)`, ...). Peer dependency `eslint: ^10`.
- ESLint 10, not 9 (revised 2026-12-02): `eslint-plugin-astro` 2.x and later require ESLint 10. Accepted cost: `eslint-plugin-react` and `eslint-plugin-jsx-a11y` still declare peers up to ESLint 9, so `react` consumers may see peer warnings. They also call context methods removed in ESLint 10 (`context.getFilename()`), so the package wraps their presets with `fixupConfigRules` from `@eslint/compat` (found in implementation, 2026-12-02).
- Source in TypeScript compiled to ESM with type declarations; pnpm in the repository (decided 2026-12-02).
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

export default [...nestjs(), ...ddd()];
```

`nestjs` re-exports `ddd` already configured for it; projects without a framework call `ddd({ drivingLayer })` from `@jsisques/eslint-config/ddd` (DDD-22). DDD is only for backends: `react`, `nextjs` and `astro` export `contexts` instead, which organises a frontend by contexts without layers ([CTX-1](./contexts.md#ctx-1-a-frontend-is-organised-by-contexts-without-the-layers-of-ddd), issue #102).

Every factory accepts a `severity` option: `severity?: 'error' | 'warn'`, default `'error'` (issue #28). It controls only the severities this package sets itself (`jsisques/*`, `project-structure/*`, `naming-convention`, `consistent-type-definitions`, `react-hooks/exhaustive-deps`, `no-restricted-imports`, `no-restricted-syntax`); upstream preset severities (typescript-eslint, react, next, astro, jsx-a11y) stay untouched. Pass `{ severity: 'warn' }` to downgrade our own rules back to warnings. Exception: `react-hooks/rules-of-hooks` is always `error`.

Framework-specific plugins are optional `peerDependencies`, so a NestJS project installs nothing from React.

Trade-off accepted: one package means one version. A rule that becomes `error` in `react` bumps the major for NestJS-only consumers too.

### D4. Versioning (release-please)

| Change | Commit type | Bump |
|---|---|---|
| New rule as `warn` | `feat:` | minor |
| Existing rule promoted to `error` | `feat!:` | major |
| Rule fixed without becoming stricter | `fix:` | patch |
| Third-party preset enabled, or plugin upgrade with stricter rules | `feat!:` | major |

Third-party presets keep their upstream severities (REACT-6, decided 2026-12-02). Revised for #28: my own rules ship as `error` by default instead of the `warn`-first rollout; the `severity` option downgrades them to `warn` per project.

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

### D7. Release pipeline

Same setup as `JSisques/agent-radar` (reviewed 2026-12-02):

- `release-please.yml`, on pushes to `main`, runs `googleapis/release-please-action` (D4) with `release-please-config.json` and `.release-please-manifest.json`. It keeps a release PR open with the next version and changelog; merging it creates the tag and GitHub Release.
- It authenticates with a `RELEASE_PLEASE_TOKEN` secret, not `GITHUB_TOKEN`: a release created with `GITHUB_TOKEN` does not trigger other workflows, so `publish.yml` would never run.
- `publish.yml` publishes to npm (D5), decoupled from versioning. It runs on `release: published`, plus `workflow_dispatch` with a tag input to retry a failed publish. It checks out the tag, runs the checks, skips if that version is already on npm, and runs `npm publish --access public`.
- Authentication: npm trusted publishing (OIDC), `id-token: write`. No `NPM_TOKEN` is stored, and every version gets provenance linking it to its commit and workflow run. The trusted publisher points to `publish.yml`.
- Direct `npm publish`, not staged publishing: merging the release PR is the approval, and a second manual 2FA step would delay every release and hide it from Renovate until approved. Since npm defaults new trusted publishers to stage-only, `npm publish` must be allowed explicitly when configuring it.
- Rejected: an `NPM_TOKEN` secret (has to be rotated, and a leak allows publishing malicious versions), and staged publishing.
- Constraints from the npm docs ([trusted publishers](https://docs.npmjs.com/trusted-publishers), checked 2026-12-02):
  - The trusted publisher is configured in the package settings on npmjs.com, so the package must exist first.
  - The configuration names the workflow file (`.github/workflows/<file>.yml`); it must match exactly, and `repository.url` in `package.json` must match the GitHub repository.
  - A new configuration expires unless its first successful publish happens within 2 days.
  - Configurations created after 2026-09-03 allow only `npm stage publish` by default; direct `npm publish` must be enabled explicitly.
  - Requires npm CLI 11.5.1 or later and Node 22.14.0 or later, on GitHub-hosted runners.
- Decided 2026-12-02.

### D8. Bootstrap and initial version

- Bootstrap, done once by hand: publish a placeholder `@jsisques/eslint-config@0.0.0` from a local machine, configure the trusted publisher (D7), then set publishing access to "Require two-factor authentication and disallow tokens".
- The release-please manifest starts at `0.0.0` and the config sets `initial-version: 0.1.0`, so the first release is `0.1.0` through the workflow. Without it, release-please finds no previous release tag and uses its default initial version, `1.0.0`, whatever the manifest says (found in release PR #5, 2026-12-02).
- Order matters because of the 2-day expiry (D7): publish the placeholder any time, but configure the trusted publisher only when the `0.1.0` release PR is ready to merge. If it expires, delete it and create a new one.
- `release-please-config.json`: `release-type: node`, `include-component-in-tag: false`, `changelog-path: CHANGELOG.md`, as in agent-radar.
- `bump-minor-pre-major: false`, unlike agent-radar: a `feat!:` bumps the major even in `0.x`, so D4 applies from the first release and a breaking change is never hidden in a minor. The first `feat!:` releases `1.0.0`.
- Rejected: `bump-minor-pre-major: true` with a manual `1.0.0` (breaking changes in `0.x` would reach consumers as minors), and starting at `1.0.0`.
- Decided 2026-12-02.

## Open questions

- [x] Q1. Exact DDD folder structure (layers, module layout, naming): [ddd.md](./ddd.md). NestJS-specific rules: [nestjs.md](./nestjs.md).
- [x] Q2. Does `ddd` apply identically to frontend and backend, or does it need options? DDD-22 in [ddd.md](./ddd.md): `ddd({ drivingLayer })` factory, re-exported preconfigured by each framework entry point; `drivingLayer` also selects the `persistence/{technology}` list, and frontends can declare their `api` protocols. Revised for issue #102: `ddd` does not apply to a frontend, which uses `contexts()` ([contexts.md](./contexts.md)).
- [x] Q3. Full list of conventions per entry point and the tool that enforces each: [rules.md](./rules.md). Server code in frontend frameworks (Q9) and `.astro` stories (Q10) are deferred.
- [x] Q4. Publish target: public npm (D5).
- [x] Q5. Pre-commit and CI setup in consuming projects (D6).
- [x] Q6. React conventions for the `react` entry point: [react.md](./react.md) (REACT-2, REACT-6; the presentation structure rules moved to DDD-27 to DDD-30 so `astro` shares them). Next.js: [nextjs.md](./nextjs.md) (NEXT-1, NEXT-2; server code deferred to Q9).
- [x] Q7. Type-only view model imports between contexts (DDD-25): `@typescript-eslint/no-restricted-imports` with `allowTypeImports`, generated per (context, target) pair; custom rule only as fallback. Spike done 2026-12-02: relative paths and tsconfig aliases (`@/contexts/...`) are both caught, so no custom rule is needed.
- [x] Q8. `astro` entry point: [astro.md](./astro.md) (ASTRO-1 to ASTRO-6). Endpoints and actions go with Q9; stories with Q10.
- [ ] Q9. Server code in frontend frameworks: are Next.js route handlers (`app/**/route.ts`) and server actions (`'use server'`), and Astro endpoints (`src/pages/**/*.ts`) and actions, allowed, and if so, where do they live? Deferred (2026-12-02).
- [ ] Q10. Stories for `.astro` artifacts: research Storybook support for Astro before requiring them (ASTRO-4). Deferred (2026-12-02). Options considered: forbid both (the backend is the only server), or allow them as thin delegates to `application`.

## Research notes

- `eslint-plugin-project-structure` (checked 2026-11-28, [README](https://github.com/Igorkowalski94/eslint-plugin-project-structure)):
  - `folder-structure` can require sibling files when one exists — candidate for "spec + command + handler together".
  - `file-composition` can restrict `*.consts.ts` to variables only. Not yet confirmed whether it can forbid constants elsewhere.
  - `independent-modules` restricts imports between folders — candidate to replace `eslint-plugin-boundaries`.
  - Confirmed by a spike on 2026-11-28, including forbidding exported constants outside constants files: see [rules.md](./rules.md#spike-results-2026-11-28). `eslint-plugin-boundaries` is not needed.
