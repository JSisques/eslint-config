# React conventions

Status: draft. Rules for the `@jsisques/eslint-config/react` entry point, also inherited by `nextjs`. They only exist because of React; framework-free rules live in [ddd.md](./ddd.md) (criterion DDD-0).

The entry point is a factory: `react({ severity: 'warn' })` downgrades this package's own rules and `exhaustive-deps` to warnings (default `'error'`, issue #28); `rules-of-hooks` stays `error` and upstream preset severities stay untouched.

Baseline: `sisques-labs/gardenia-web` (see DDD-22 in [ddd.md](./ddd.md)).

## Moved to `ddd`, and later to `contexts()`

On 2026-12-02 the presentation structure rules moved to [ddd.md](./ddd.md), because they depend on the `presentation` layer, not on React, and `astro` needs them too (ASTRO-3). IDs kept for history. Since issue #102 the structure of a frontend is in [contexts.md](./contexts.md) (CTX-1 to CTX-6), and those DDD rules only remain for libraries.

| Old ID | New ID | Rule |
|---|---|---|
| REACT-1 | DDD-27 | Closed list of `presentation` grouping folders |
| REACT-3 | DDD-28 | Main file suffix per kind |
| REACT-4 | DDD-29 | Only hooks and stores import `application` |
| REACT-5 | DDD-30 | Import direction between presentation kinds |

## Decisions

### REACT-2. Required files per presentation artifact

Each artifact has its own folder (DDD-2). Next to the main file (names: CTX-5):

| Kind | Spec | Story |
|---|---|---|
| `components` | `.spec.tsx` | `.stories.tsx` |
| `screens` | `.spec.tsx` | `.stories.tsx` |
| `layouts` | `.spec.tsx` | `.stories.tsx` |
| `providers` | `.spec.tsx` | — |
| `hooks` | `.spec.ts` | — |
| `stores` | `.spec.ts` | — |
| `api`, `schemas`, `utils` | `.spec.ts` | — |

- Applies to `.tsx` artifacts; `.astro` artifacts follow ASTRO-4.
- The spec and the story can import the main file they sit next to, for every kind (CTX-3).
- Hooks and stores render nothing, so a story would be artificial; providers are tested by rendering, but have no visual state to catalogue.
- Rejected: spec and story for every kind (as in gardenia-web), and spec only (Storybook coverage would no longer be guaranteed).
- Decided 2026-12-02.

### REACT-6. Third-party plugins

- `eslint-plugin-react`: `recommended` plus `jsx-runtime` (no `React` import needed for JSX).
- `eslint-plugin-react-hooks`: `rules-of-hooks` and `exhaustive-deps`.
- `eslint-plugin-jsx-a11y`: `recommended`.
- All three are optional `peerDependencies` (D3), so non-React consumers install none of them.
- Presets keep their upstream severities; D4's `warn`-first rollout applies only to my own rules. Enabling a new preset, or a plugin upgrade that makes rules stricter, is `feat!:` (major).
- Rejected: dropping `jsx-a11y` (accessibility would stop being checked deterministically), and `react-hooks` alone.
- Decided 2026-12-02.
