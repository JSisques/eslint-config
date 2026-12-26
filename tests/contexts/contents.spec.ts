import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { contexts } from '../../src/react.js';
import { lintText } from '../helpers/lint.js';
import { ENTRY_POINTS, NO_STRUCTURE } from './entry-points.js';

const ROOT = fileURLToPath(new URL('../fixtures/contexts/valid/', import.meta.url));
const COMPOSITION = 'project-structure/file-composition';
const GRAPHQL = 'jsisques/no-inline-graphql';
const PARENT = 'jsisques/no-parent-imports';
const CONTEXT = 'src/contexts/plants';
const COMPONENT = `${CONTEXT}/components/plant-card/plant-card.component.tsx`;
const SCHEMA = `${CONTEXT}/schemas/note-create/note-create.schema.ts`;
const UTIL = `${CONTEXT}/utils/format-price/format-price.util.ts`;
const API = `${CONTEXT}/api/rest/plant/plant.rest.ts`;
const GRAPHQL_API = `${CONTEXT}/api/graphql/plant/plant.graphql.ts`;
const QUERY = `${CONTEXT}/api/graphql/queries/plant-find/plant-find.graphql-query.ts`;
const MUTATION = `${CONTEXT}/api/graphql/mutations/plant-create/plant-create.graphql-mutation.ts`;
const FRAGMENT = `${CONTEXT}/api/graphql/fragments/plant-fields/plant-fields.graphql-fragment.ts`;
const GQL = "import { gql } from 'graphql-tag';\n";

const lint = async (file: string, code: string, severity: 'error' | 'warn' = 'error') =>
  (await lintText([...contexts({ root: ROOT, severity }), NO_STRUCTURE], code, file, ROOT))
    .filter(({ ruleId }) => ruleId === COMPOSITION || ruleId === GRAPHQL || ruleId === PARENT)
    .map((message) => [message.ruleId, message.severity]);

const exported = (name: string) => `export const ${name} = () => null;\n`;

describe('names of the exports (CTX-5)', () => {
  it.each([
    [COMPONENT, 'export function PlantCard() { return null; }\n'],
    [`${CONTEXT}/screens/plant-list/plant-list.screen.tsx`, exported('PlantListScreen')],
    [`${CONTEXT}/layouts/plant/plant.layout.tsx`, exported('PlantLayout')],
    [`${CONTEXT}/providers/plant/plant.provider.tsx`, exported('PlantProvider')],
    [`${CONTEXT}/hooks/use-plants/use-plants.hook.ts`, exported('usePlants')],
    [`${CONTEXT}/stores/plant/plant.store.ts`, exported('usePlantStore')],
    [`${CONTEXT}/stores/plant/plant.store.ts`, 'export const $plant = atom([]);\n'],
    [SCHEMA, "export const noteCreateSchema = z.object({});\nexport type NoteCreate = z.infer<typeof noteCreateSchema>;\n"],
    [UTIL, 'export interface IPrice { value: number }\nexport function formatPrice(price: IPrice) { return price; }\n'],
    [`${CONTEXT}/utils/plan-3d/plan-3d.util.ts`, exported('plan3d')],
    [`${CONTEXT}/components/plan-3d/plan-3d.component.tsx`, exported('Plan3d')],
    [API, "export interface IPlant { id: string }\nexport const PATH = '/plants';\nexport const findPlants = () => PATH;\nexport const createPlant = () => PATH;\n"],
    [QUERY, `${GQL}export const PLANT_FIND_QUERY = gql\`query { a }\`;\n`],
    [MUTATION, `${GQL}export const PLANT_CREATE_MUTATION = gql('mutation { a }');\n`],
    [FRAGMENT, `${GQL}export const PLANT_FIELDS_FRAGMENT = gql\`fragment A on B { id }\`;\n`],
  ])('accepts %s: %j', async (file, code) => {
    expect(await lint(file, code)).toEqual([]);
    expect(await lint(file.replace(CONTEXT, 'src/shared'), code)).toEqual([]);
  });

  it.each([
    [COMPONENT, exported('Foo')],
    [`${CONTEXT}/hooks/use-plants/use-plants.hook.ts`, exported('fetchPlants')],
    [SCHEMA, 'export const schema = z.object({});\n'],
    [UTIL, exported('format')],
    [UTIL, `${exported('formatPrice')}${exported('formatDate')}`],
    [QUERY, `${GQL}export const FIND = gql\`query { a }\`;\n`],
    [MUTATION, `${GQL}export const CREATE = gql\`mutation { a }\`;\n`],
    [FRAGMENT, `${GQL}export const FIELDS = gql\`fragment A on B { id }\`;\n`],
  ])('errors on %s: %j', async (file, code) => {
    expect(await lint(file, code)).toEqual([[COMPOSITION, 2]]);
    expect(await lint(file.replace(CONTEXT, 'src/shared'), code)).toEqual([[COMPOSITION, 2]]);
    expect(await lint(file, code, 'warn')).toEqual([[COMPOSITION, 1]]);
  });

  it('does not check specs and stories, nor exported constants (no DDD-15)', async () => {
    const code = "export const Empty = {};\nexport const LONG = 'a';\n";
    expect(await lint(COMPONENT.replace('.tsx', '.stories.tsx'), code)).toEqual([]);
    expect(await lint('src/core/http/client.ts', code)).toEqual([]);
  });
});

describe('gql only in the documents (CTX-6)', () => {
  const INLINE = `${GQL}const FIND = gql\`query { a }\`;\n`;

  it.each([
    GRAPHQL_API,
    `${CONTEXT}/hooks/use-plants/use-plants.hook.ts`,
    COMPONENT,
    'src/core/http/client.ts',
    'src/shared/api/graphql/session/session.graphql.ts',
  ])('errors in %s', async (file) => {
    expect((await lint(file, INLINE)).filter(([ruleId]) => ruleId === GRAPHQL)).toEqual([[GRAPHQL, 2]]);
    expect((await lint(file, INLINE, 'warn')).filter(([ruleId]) => ruleId === GRAPHQL)).toEqual([[GRAPHQL, 1]]);
  });

  it('names api/graphql/ in its message', async () => {
    const messages = await lintText([...contexts({ root: ROOT }), NO_STRUCTURE], INLINE, GRAPHQL_API, ROOT);
    expect(messages.find(({ ruleId }) => ruleId === GRAPHQL)?.message).toContain('in `api/graphql/`');
  });
});

describe.each(ENTRY_POINTS)('config of contexts() with %s', (_name, factory) => {
  it('has no rule of DDD that needs layers', () => {
    const config = factory({ root: ROOT });
    const ours = config.flatMap((block) => Object.keys(block.rules ?? {}));
    expect([...new Set(ours)].sort()).toEqual([
      'jsisques/no-inline-graphql',
      'jsisques/no-parent-imports',
      'project-structure/file-composition',
      'project-structure/folder-structure',
      'project-structure/independent-modules',
    ]);
    expect(config.every((block) => block.name?.startsWith('@jsisques/contexts/'))).toBe(true);
    expect(config.some((block) => block.settings)).toBe(false);
  });

  it('errors on a ../ import', async () => {
    const messages = await lintText(
      [...factory({ root: ROOT }), NO_STRUCTURE],
      "import { value } from '../plant-badge/plant-badge.component';\nexport { value };\n",
      COMPONENT,
      ROOT,
    );
    expect(messages.filter(({ ruleId }) => ruleId === PARENT)).toHaveLength(1);
  });

  it('throws on an unknown severity', () => {
    expect(() => factory({ root: ROOT, severity: 'off' } as never)).toThrow(/severity/);
  });
});

describe('entry points (S2)', () => {
  it.each(['react', 'nextjs', 'astro'])('%s no longer exports ddd', async (entry) => {
    expect(await import(`../../src/${entry}.ts`)).not.toHaveProperty('ddd');
  });
});
