# Astro conventions

Status: draft. Rules for the `@jsisques/eslint-config/astro` entry point. They only exist because of Astro; framework-free rules live in [ddd.md](./ddd.md) (criterion DDD-0).

The entry point is a factory: `astro({ severity: 'warn' })` downgrades this package's own rules to warnings (default `'error'`, issue #28); upstream preset severities stay untouched.

## Decisions

### ASTRO-1. `astro` is independent and composes with `react`

- `astro` includes base plus `eslint-plugin-astro`, and nothing from React.
- A project with React islands composes both: `export default [...astro(), ...react()];`. A pure Astro site installs nothing from React (optional `peerDependencies`, D3).
- Both entry points include base. Composing them must not break: they import the same plugin objects from the package, so flat config sees the same instance twice instead of a conflicting redefinition. To be confirmed in implementation.
- Rejected: `astro` built on `react` like `nextjs` (forces React on static sites), and never linting React islands.
- Decided 2026-12-02.

### ASTRO-2. DDD is optional, as everywhere

- `astro` re-exports `ddd` preconfigured with `drivingLayer: 'presentation'` (DDD-22), like `react`.
- A content site does not add it; an Astro app with logic does: `import astro, { ddd } from '@jsisques/eslint-config/astro'; export default [...astro(), ...ddd()];`.
- With React islands, both preconfigured `ddd` exports pass the same `drivingLayer`; the project calls only one of them.
- Rejected: `astro` without `ddd`.
- Decided 2026-12-02.

### ASTRO-3. Presentation structure is shared through `ddd`

- The presentation structure rules (folders, suffixes, `application` boundary, import direction) live in `ddd` as DDD-27 to DDD-30, applied when `drivingLayer` is `'presentation'`. They were REACT-1, REACT-3, REACT-4 and REACT-5.
- `.astro` components, screens and layouts use the same folders and suffixes (`{name}.component.astro`).
- `react` and `astro` keep only what is framework-specific: required spec and story files, and third-party presets.
- Rejected: duplicating the rules in `astro` (maintained twice, free to diverge).
- Decided 2026-12-02.

### ASTRO-4. Required files per `.astro` artifact

- `.astro` components, screens and layouts require a spec next to the main file: `{name}.component.spec.ts`, written with Astro's Container API in Vitest.
- No story for now: Storybook has no official `.astro` support. Whether to require stories is open (Q10 in [README.md](./README.md)); requiring them later makes the rule stricter (`feat!:`, major, D4).
- `.tsx` artifacts in the same project (React islands) follow REACT-2.
- Rejected for now: no required files (no test guarantee).
- Decided 2026-12-02.

### ASTRO-5. `src/pages/` holds thin routes

- `.astro` files in `src/pages/` only import `screens` and `layouts` from `presentation`; the routing side of DDD-30, like NEXT-1.
- `.md` and `.mdx` pages are allowed there as content.
- Endpoints (`src/pages/**/*.ts`) are server code: same open question as Next.js server code (Q9).
- Rejected: forbidding `.md`/`.mdx` in `src/pages/` (content only through `src/content/`), and leaving `src/pages/` unrestricted.
- Decided 2026-12-02.

### ASTRO-6. Third-party presets

- `eslint-plugin-astro`: `recommended` and `jsx-a11y-recommended` (accessibility in `.astro`, like REACT-6 for `.tsx`).
- `eslint-plugin-astro` and `eslint-plugin-jsx-a11y` are optional `peerDependencies` (D3); `jsx-a11y` is shared with `react`.
- Upstream severities (REACT-6, D4).
- Rejected: `recommended` only (no accessibility checks in `.astro`, inconsistent with React).
- Decided 2026-12-02.
