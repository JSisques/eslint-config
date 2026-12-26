# Next.js conventions

Status: draft. Rules for the `@jsisques/eslint-config/nextjs` entry point, which includes `react` ([react.md](./react.md)). They only exist because of Next.js; framework-free rules live in [ddd.md](./ddd.md) (criterion DDD-0).

The entry point is a factory: `nextjs({ severity: 'warn' })` downgrades this package's own rules to warnings (default `'error'`, issue #28); upstream preset severities stay untouched.

## Decisions

### NEXT-1. `src/app/` holds thin routes

- Files in `src/app/` (`page.tsx`, `layout.tsx`, `route.ts`, and the other Next.js special files) only import `screens` and `layouts`, of a context or of `src/shared/`, plus Next.js metadata.
- No logic and no loose components in `app/`: it is wiring; all UI lives in the contexts or in `src/shared/`.
- This is the "only the framework's routing imports screens" side of CTX-3.
- App-wide providers are mounted by a root layout, such as `src/shared/layouts/root/`, which `app/layout.tsx` imports; `app/` never imports providers directly.
- Rejected: also allowing `providers`, and leaving `app/` unrestricted.
- Decided 2026-12-02.

### NEXT-2. Third-party preset

- `@next/eslint-plugin-next`: `recommended` plus `core-web-vitals`, as `create-next-app` ships it.
- Optional `peerDependency` (D3); upstream severities (REACT-6, D4).
- Rejected: `recommended` only.
- Decided 2026-12-02.
