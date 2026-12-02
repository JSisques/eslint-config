# React conventions

Status: draft. Rules for the `@jsisques/eslint-config/react` entry point, also inherited by `nextjs`. They only exist because of React; framework-free rules live in [ddd.md](./ddd.md) (criterion DDD-0).

Baseline: `sisques-labs/gardenia-web` (see DDD-22 in [ddd.md](./ddd.md)).

## Decisions

### REACT-1. Grouping folders in `presentation` come from a closed list

| Folder | Holds |
|---|---|
| `components/` | Reusable UI components |
| `hooks/` | Custom hooks |
| `screens/` | The view bound to a route; the framework's routing only imports screens |
| `layouts/` | Wrappers shared by several screens |
| `providers/` | React context providers |
| `stores/` | Client state stores |

- Applies to `presentation/` in every context and in `src/shared/presentation/`.
- Any other folder is an error. Adding a value loosens the rule (`feat:`, minor), like DDD-3.
- Decided 2026-12-02.

### REACT-2. Required files per presentation artifact

Each artifact has its own folder (DDD-2). Next to the main file:

| Kind | Spec | Story |
|---|---|---|
| `components` | `.spec.tsx` | `.stories.tsx` |
| `screens` | `.spec.tsx` | `.stories.tsx` |
| `layouts` | `.spec.tsx` | `.stories.tsx` |
| `providers` | `.spec.tsx` | — |
| `hooks` | `.spec.ts` | — |
| `stores` | `.spec.ts` | — |

- Hooks and stores render nothing, so a story would be artificial; providers are tested by rendering, but have no visual state to catalogue.
- Rejected: spec and story for every kind (as in gardenia-web), and spec only (Storybook coverage would no longer be guaranteed).
- Main file names: REACT-3.
- Decided 2026-12-02.

### REACT-3. Main file names carry a suffix per kind

| Kind | Folder | Main file |
|---|---|---|
| `components` | `components/{name}/` | `{name}.component.tsx` |
| `screens` | `screens/{name}/` | `{name}.screen.tsx` |
| `layouts` | `layouts/{name}/` | `{name}.layout.tsx` |
| `providers` | `providers/{name}/` | `{name}.provider.tsx` |
| `hooks` | `hooks/use-{name}/` | `use-{name}.hook.ts` |
| `stores` | `stores/{name}/` | `{name}.store.ts` |

- Spec and story files share the main file's base name (`{name}.component.spec.tsx`, `{name}.component.stories.tsx`).
- Same convention as the backend suffixes (`.vo.ts`, `.handler.ts`); keeps the existing `use-{name}.hook.ts` from gardenia-web.
- Rejected: no suffix (`{name}.tsx`), with the kind given only by the folder.
- Decided 2026-12-02.

### REACT-4. Only hooks and stores import `application`

- Within `presentation`, only `hooks/` and `stores/` may import from `application` (commands, queries and their handlers). They are the boundary between the UI and the use cases.
- `components/`, `screens/`, `layouts/` and `providers/` reach `application` only through hooks or stores.
- Narrows DDD-14 inside the driving layer; the layer matrix itself is unchanged.
- Rejected: also letting screens call handlers (logic split between screens and hooks), and no restriction inside `presentation`.
- Decided 2026-12-02.

### REACT-5. Import direction between presentation kinds

| From | May import |
|---|---|
| `screens` | `layouts`, `components`, `hooks`, `stores`, `providers` |
| `layouts` | `components`, `hooks`, `providers` |
| `components` | `components`, `hooks` |
| `hooks` | `hooks`, `stores` |
| `providers` | `hooks`, `stores` (a provider exposes state to its subtree and renders no UI of its own) |
| `stores` | — (only `application`, REACT-4) |

- Nothing in `presentation` imports `screens`; only the framework's routing does (for example Next.js `app/`).
- Prevents cycles and components that depend on pages or layouts.
- Layouts mount providers: app-wide providers (theme, session, query client) live in a root layout, for example `src/shared/presentation/layouts/root/`, which the framework's root route imports (NEXT-1). Added 2026-12-02.
- Rejected: only forbidding imports of `screens`, and no rules inside `presentation`.
- Decided 2026-12-02.

### REACT-6. Third-party plugins

- `eslint-plugin-react`: `recommended` plus `jsx-runtime` (no `React` import needed for JSX).
- `eslint-plugin-react-hooks`: `rules-of-hooks` and `exhaustive-deps`.
- `eslint-plugin-jsx-a11y`: `recommended`.
- All three are optional `peerDependencies` (D3), so non-React consumers install none of them.
- Presets keep their upstream severities; D4's `warn`-first rollout applies only to my own rules. Enabling a new preset, or a plugin upgrade that makes rules stricter, is `feat!:` (major).
- Rejected: dropping `jsx-a11y` (accessibility would stop being checked deterministically), and `react-hooks` alone.
- Decided 2026-12-02.
