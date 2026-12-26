# Frontend conventions

Rules of the `contexts()` factory that `react`, `nextjs` and `astro` export. A backend uses `ddd()` ([ddd.md](./ddd.md)).

## Decisions

### CTX-1. A frontend is organised by contexts, without the layers of DDD

- `src/` has the bounded contexts of the backend (`src/contexts/{context}/`), `src/shared/` for what several contexts use and `src/core/` for technical code: http clients, languages, errors.
- `domain`, `application`, `infrastructure` and `presentation` do not exist, and neither do commands, queries, value objects, repositories or tokens. No rule of DDD that needs them runs.
- Reason: the first real use, `apps/web` of JSisques/scaffold, showed that the layers of DDD-22 do not fit.
  - The business rules live in the api, because the browser can skip them and other clients do not go through the web app. `domain` had no domain in it, only the data to show and the contract with the api.
  - The handlers only forwarded the call to a repository.
  - The value objects only existed because of DDD-35, and repeated limits that the api already checks.
- What stays the same: one folder for each artifact (DDD-2), suffixes and names of the exports (DDD-28), the alias (DDD-32) and [React](./react.md), [Next.js](./nextjs.md) and [Astro](./astro.md) rules.
- DDD-15 does not apply: there is no `constants/` folder, so an exported constant can live next to what uses it.
- The factory is `contexts()` because `ddd()` no longer says what it does. Its options are `root` and `severity`. It replaces the `ddd()` that the three entry points exported.
- `ddd({ drivingLayer: 'presentation' })` stays only with `layout: 'library'` (DDD-31). In an application it throws an error that points here.
- Rejected:
  - keeping the layers and making `application` and the value objects optional: `domain` would still hold things that are not domain;
  - `react()` without structure rules: each project would order its folders in its own way;
  - folders by kind without contexts: everything about one subject would be spread over the application;
  - keeping `ddd()` for a client with its own domain, such as an editor: there is no such project, and it means two frontend structures.
- Decided 2026-12-26 (issue #102). Replaces DDD-22 and DDD-27 to DDD-30 for applications.

### CTX-2. The folders come from a closed list

| Folder | Holds |
|---|---|
| `api/` | Calls to the api and their types (CTX-6) |
| `components/` | Pieces of interface |
| `screens/` | The view of a route |
| `layouts/` | The frame of several screens |
| `hooks/` | Queries, mutations and the state of a view |
| `stores/` | Shared client state |
| `providers/` | React contexts |
| `schemas/` | Validation of forms, as a help for the user |
| `utils/` | Pure functions, such as formats |
| `i18n/` | The texts of the context, one file for each language |

- The same folders in each context and in `src/shared/`. All of them are optional; any other one is an error.
- A context, `src/shared/` and `src/contexts/` have no files of their own. Files directly in `src/` wire the application, and `src/core/` is free.
- Adding a folder loosens the rule (`feat:`, minor).
- Reference: `gardenia-web`, where 13 contexts have `i18n`, 9 `schemas`, 3 `utils` and 2 `providers`.

### CTX-3. What each folder imports

| From | May import |
|---|---|
| `api` | `utils`; in `graphql/`, also its documents (CTX-6) |
| `components` | `components`, `hooks`, `schemas`, `utils` |
| `screens` | Everything except `api` and other screens |
| `layouts` | `components`, `hooks`, `providers`, `utils` |
| `hooks` | `api`, `hooks`, `stores`, `schemas`, `utils` |
| `stores` | `api`, `utils` |
| `providers` | `hooks`, `stores`, `utils` |
| `schemas` | `utils` |
| `utils` | `utils` |
| `i18n` | Nothing |

- The folders are those of the own context or of `src/shared/`: a component cannot import `shared/api` either. Every folder can also import `src/core/` and packages.
- A context never imports another context, not even with `import type`. `src/shared/` and `src/core/` never import a context, and `src/core/` does not import `src/shared/`.
- Only the files directly in `src/` and the routing folder of the framework import a screen (NEXT-1, ASTRO-5).
- A spec or a story has the limits of its folder, and can also import the main file that it sits next to (issue #101).

### CTX-4. Required files next to each artifact

| Folder | Spec | Story |
|---|---|---|
| `components`, `screens`, `layouts` (`.tsx`) | `.spec.tsx` | `.stories.tsx` |
| `components`, `screens`, `layouts` (`.astro`) | `.spec.ts` | — (ASTRO-4) |
| `providers` | `.spec.tsx` | — |
| `api`, `hooks`, `stores`, `schemas`, `utils` | `.spec.ts` | — |
| GraphQL documents, `i18n` | — | — |

- Everything that can be seen has a story. Providers have none, because they render nothing of their own.

### CTX-5. Names of files and exports

| Folder | Main file | Export |
|---|---|---|
| `components` | `note-card/note-card.component.{tsx,astro}` | `NoteCard` |
| `screens` | `note-list/note-list.screen.{tsx,astro}` | `NoteListScreen` |
| `layouts` | `note/note.layout.{tsx,astro}` | `NoteLayout` |
| `providers` | `note/note.provider.tsx` | `NoteProvider` |
| `hooks` | `use-notes/use-notes.hook.ts` | `useNotes` |
| `stores` | `note/note.store.ts` | `useNoteStore`, or `$note` if it is not a hook |
| `schemas` | `note-create/note-create.schema.ts` | `noteCreateSchema` |
| `utils` | `format-price/format-price.util.ts` | `formatPrice` |
| `api` | `graphql/note/note.graphql.ts` (CTX-6) | Several functions and types, with any name |
| `i18n` | `en.json` | — |

- Types and interfaces can be exported next to the main export, as in DDD-28, which has the reasons for the names.
- ESLint does not lint `.json`, so nothing checks the names of the languages. A TypeScript file in `i18n/` is an error.

### CTX-6. `api/` has one folder for each technology

```text
api/
  graphql/
    note/note.graphql.ts                                         findNotes(), createNote(), INote
    queries/note-find-all/note-find-all.graphql-query.ts         NOTE_FIND_ALL_QUERY
    mutations/note-create/note-create.graphql-mutation.ts        NOTE_CREATE_MUTATION
    fragments/note-fields/note-fields.graphql-fragment.ts        NOTE_FIELDS_FRAGMENT
  rest/
    note-photo/note-photo.rest.ts
  websocket/
    note/note.websocket.ts
  trpc/
    note/note.trpc.ts
```

- Closed list: `graphql`, `rest`, `grpc-web`, `websocket` and `trpc`. One context can use several at once, and nothing has to be declared. Adding a value loosens the rule (`feat:`, minor).
- `{name}.{technology}.ts` exports functions that ask for data, and the types of the answers. The clients (fetch, GraphQL, socket) live in `src/core/`.
- Hooks and stores only import those files, never a GraphQL document: TanStack Query receives a function, so the technology stays inside `api/`. Apollo Client and urql, whose hooks receive the document, would need this to be loosened.
- Each operation and each shared fragment has its own file, with one export named after it. `gql` (tagged template or call) is an error anywhere else in `src/`. It matches the name `gql` only, not aliases or other tags.
- A document only imports fragments. A fragment can import other fragments.
- There is no `responses/`: the types live next to the functions that return them.
- Rejected:
  - `api/note/note.api.ts` for every technology: moving a call from REST to GraphQL would not touch the hooks, but nothing shows which technology is used, and ESLint could only check that `gql` is in `api/`;
  - the technology only in the suffix (`api/note/note.graphql.ts`): the documents would have no clear place;
  - the `api` option of DDD-22: the rules are always on, so there is nothing to declare.
