import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd, type IDddOptions } from '../../src/ddd.js';
import { ddd as nextjsDdd } from '../../src/nextjs.js';
import { ddd as reactDdd } from '../../src/react.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const RULE = 'project-structure/file-composition';
const CONTEXT = 'src/contexts/notes';
const PRESENTATION = `${CONTEXT}/presentation`;
const COMPONENT = `${PRESENTATION}/components/note-card/note-card.component.tsx`;
const SCREEN = `${PRESENTATION}/screens/note-list/note-list.screen.tsx`;
const LAYOUT = `${PRESENTATION}/layouts/note/note.layout.tsx`;
const PROVIDER = `${PRESENTATION}/providers/note/note.provider.tsx`;
const HOOK = `${PRESENTATION}/hooks/use-note-list/use-note-list.hook.ts`;
const STORE = `${PRESENTATION}/stores/note/note.store.ts`;
const RESPONSE = `${CONTEXT}/infrastructure/api/rest/responses/note/note.rest-response.ts`;

const severities = async (config: ReturnType<typeof ddd>, file: string, code: string) =>
  (await lintText(config, code, file, ROOT)).filter(({ ruleId }) => ruleId === RULE).map(({ severity }) => severity);

const lint = (file: string, code: string, options: Partial<IDddOptions> = {}) =>
  severities(ddd({ drivingLayer: 'presentation', root: ROOT, ...options }), file, code);

const VALID: [string, string, string][] = [
  ['a component without a suffix', COMPONENT, 'export function NoteCard() { return null; }\n'],
  ['a component as an arrow function', COMPONENT, 'export const NoteCard = () => null;\n'],
  ['a component as a class', COMPONENT, "import { Component } from 'react';\nexport class NoteCard extends Component {}\n"],
  ['a memo component', COMPONENT, "import { memo } from 'react';\nexport const NoteCard = memo(() => null);\n"],
  ['a React.memo component', COMPONENT, "import React from 'react';\nexport const NoteCard = React.memo(() => null);\n"],
  [
    'a forwardRef component',
    COMPONENT,
    "import { forwardRef } from 'react';\nexport const NoteCard = forwardRef<HTMLDivElement, object>((props, ref) => <div ref={ref} {...props} />);\n",
  ],
  ['a component with its props', COMPONENT, 'export interface IProps { a: string }\nexport type Size = 1;\nexport function NoteCard(props: IProps) { return null; }\n'],
  [
    'a component with private declarations',
    COMPONENT,
    'const MAX = 3;\nfunction Row() { return null; }\nconst Cell = () => null;\nexport function NoteCard() { const rows = MAX; const render = () => rows; return <Row />; }\n',
  ],
  ['a component as the default export', COMPONENT, 'export default function NoteCard() { return null; }\n'],
  ['a component exported by default later', COMPONENT, 'const NoteCard = () => null;\nexport default NoteCard;\n'],
  ['a screen', SCREEN, 'export const NoteListScreen = () => null;\n'],
  ['a layout', LAYOUT, 'export default function NoteLayout() { return null; }\n'],
  ['a provider', PROVIDER, 'export const NoteProvider = () => null;\n'],
  ['a hook', HOOK, 'export function useNoteList() { return []; }\n'],
  ['a store that is a hook', STORE, "import { create } from 'zustand';\nexport const useNoteStore = create<object>()(() => ({}));\n"],
  ['a store that is not a hook', STORE, "import { atom } from 'nanostores';\nexport const $note = atom([]);\n"],
];

const INVALID: [string, string, string][] = [
  ['a component with another name', COMPONENT, 'export function Foo() { return null; }\n'],
  ['a component with a suffix', COMPONENT, 'export function NoteCardComponent() { return null; }\n'],
  ['a second exported component', COMPONENT, 'export function NoteCard() { return null; }\nexport function SecondComponent() { return null; }\n'],
  ['a memo component with another name', COMPONENT, "import { memo } from 'react';\nexport const Foo = memo(() => null);\n"],
  ['a component renamed when it is exported', COMPONENT, 'function NoteCard() { return null; }\nexport { NoteCard as Foo };\n'],
  ['another name exported by default later', COMPONENT, 'const Foo = () => null;\nexport default Foo;\n'],
  ['a screen with another name', SCREEN, 'export const Foo = () => null;\n'],
  ['a screen without its suffix', SCREEN, 'export const NoteList = () => null;\n'],
  ['a default layout with another name', LAYOUT, 'export default function Foo() { return null; }\n'],
  ['a provider with another name', PROVIDER, 'export const Foo = () => null;\n'],
  ['a hook without the use prefix', HOOK, 'export function fetchThings() { return []; }\n'],
  ['a store with another name', STORE, 'export const foo = () => 1;\n'],
  ['a store without use or $', STORE, "import { create } from 'zustand';\nexport const noteStore = create(() => ({}));\n"],
];

describe('names of the presentation exports (DDD-28)', () => {
  it.each(VALID)('accepts %s', async (_case, file, code) => {
    expect(await lint(file, code)).toEqual([]);
    expect(await lint(file.replace(CONTEXT, 'src/shared'), code)).toEqual([]);
  });

  it.each(INVALID)('errors on %s', async (_case, file, code) => {
    expect(await lint(file, code)).toEqual([2]);
    expect(await lint(file.replace(CONTEXT, 'src/shared'), code)).toEqual([2]);
  });

  it.each([
    ['react', reactDdd],
    ['nextjs', nextjsDdd],
  ])('works with the ddd of %s', async (_entry, entryDdd) => {
    expect(await severities(entryDdd({ root: ROOT }), COMPONENT, 'export const NoteCard = () => null;\n')).toEqual([]);
    expect(await severities(entryDdd({ root: ROOT }), COMPONENT, 'export const Foo = () => null;\n')).toEqual([2]);
  });

  it.each([
    ['a story', COMPONENT.replace('.tsx', '.stories.tsx')],
    ['a component spec', COMPONENT.replace('.tsx', '.spec.tsx')],
    ['a hook spec', HOOK.replace('.ts', '.spec.ts')],
  ])('does not check %s', async (_case, file) => {
    const code = "const meta = { title: 'a' };\nexport default meta;\nexport const Empty = {};\nexport const Long = { args: { title: 'b' } };\n";
    expect(await lint(file, code)).toEqual([]);
  });

  it('follows the severity option', async () => {
    expect(await lint(COMPONENT, 'export const Foo = () => null;\n', { severity: 'warn' })).toEqual([1]);
  });

  it('changes nothing in a backend', async () => {
    const constant = 'export const Long = {};\n';
    expect(await lint(COMPONENT, 'export const Foo = () => null;\n', { drivingLayer: 'transport' })).toEqual([]);
    expect(await lint(COMPONENT.replace('.tsx', '.stories.tsx'), constant, { drivingLayer: 'transport' })).toEqual([2]);
  });
});

describe('names of the REST responses (DDD-22)', () => {
  it('accepts the interface named after the file', async () => {
    expect(await lint(RESPONSE, 'export interface INoteRestResponse { id: string }\n', { api: ['rest'] })).toEqual([]);
  });

  it.each([
    ['another name', 'export interface IFoo { id: string }\n'],
    ['something that is not an interface', 'export type NoteRestResponse = { id: string };\n'],
  ])('errors on %s', async (_case, code) => {
    expect((await lint(RESPONSE, code, { api: ['rest'] })).length).toBeGreaterThan(0);
  });

  it('is off when api does not include rest', async () => {
    expect(await lint(RESPONSE, 'export interface IFoo { id: string }\n')).toEqual([]);
  });
});
