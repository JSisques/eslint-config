import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd, type IDddOptions } from '../../src/ddd.js';
import { ddd as nestjsDdd } from '../../src/nestjs.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/library/', import.meta.url));
const CONTEXT = 'src';
const API = `${CONTEXT}/infrastructure/api`;
const QUERY = `${API}/graphql/queries/plant-find-by-id/plant-find-by-id.graphql-query.ts`;
const MUTATION = `${API}/graphql/mutations/plant-create/plant-create.graphql-mutation.ts`;
const FRAGMENT = `${API}/graphql/fragments/plant-fields/plant-fields.graphql-fragment.ts`;
const RESPONSE = `${API}/graphql/responses/plant/plant.graphql-response.ts`;
const REPOSITORY = `${API}/graphql/repositories/plant-write-graphql/plant-write-graphql.repository.ts`;
const GQL = "import { gql } from 'graphql-tag';\n";

const COMPOSITION = 'project-structure/file-composition';
const OPERATIONS = 'jsisques/no-inline-graphql';

type Options = Partial<IDddOptions>;

const ids = async (rules: string[], file: string, options: Options = {}, code = 'export {};\n') =>
  (await lintText(ddd({ layout: 'library', drivingLayer: 'presentation', root: ROOT, ...options }), code, file, ROOT))
    .filter((message) => message.ruleId !== null && rules.includes(message.ruleId))
    .map((message) => [message.ruleId, message.severity]);

const contents = (file: string, code: string, options: Options = { api: ['graphql'] }) =>
  ids([COMPOSITION, OPERATIONS], file, options, code);

describe('api option (DDD-22)', () => {
  it('is accepted by a library', () => {
    expect(() => ddd({ layout: 'library', drivingLayer: 'presentation', api: ['graphql'], root: ROOT })).not.toThrow();
  });

  it.each([
    ['an empty array', []],
    ['a repeated protocol', ['rest', 'rest']],
    ['an unknown protocol', ['soap']],
    ['a string', 'graphql'],
  ])('throws on %s', (_case, api) => {
    expect(() => ddd({ layout: 'library', drivingLayer: 'presentation', api } as never)).toThrow(/ddd: api must be/);
  });

  it('throws in a backend, where the option has no effect', () => {
    expect(() => ddd({ drivingLayer: 'transport', api: ['graphql'] })).toThrow(/ddd: api needs drivingLayer/);
    // @ts-expect-error the nestjs entry point does not take the option
    expect(() => nestjsDdd({ api: ['graphql'] })).toThrow(/ddd: api needs drivingLayer/);
  });
});

describe('GraphQL operation files (DDD-22)', () => {
  const query = (name: string) => `export const ${name} = gql\`query PlantFindById { plant { id } }\`;\n`;

  it.each([
    ['a query named after its file', QUERY, GQL + query('PLANT_FIND_BY_ID_QUERY')],
    ['a query built by a gql() call', QUERY, `${GQL}export const PLANT_FIND_BY_ID_QUERY = gql('query { a }');\n`],
    ['a mutation named after its file', MUTATION, `${GQL}export const PLANT_CREATE_MUTATION = gql\`mutation { a }\`;\n`],
    ['a fragment named after its file', FRAGMENT, `${GQL}export const PLANT_FIELDS_FRAGMENT = gql\`fragment PlantFields on Plant { id }\`;\n`],
    [
      'a query that uses a shared fragment',
      QUERY,
      `${GQL}import { PLANT_FIELDS_FRAGMENT } from '../../fragments/plant-fields/plant-fields.graphql-fragment';\nexport const PLANT_FIND_BY_ID_QUERY = gql\`query { plant { ...PlantFields } } \${PLANT_FIELDS_FRAGMENT}\`;\n`,
    ],
    ['a response named after its file', RESPONSE, 'export interface IPlantGraphqlResponse {\n  id: string;\n}\n'],
  ])('accepts %s', async (_case, file, code) => {
    expect(await contents(file, code)).toEqual([]);
  });

  it.each([
    ['a query not named after its file', QUERY, GQL + query('FIND_PLANT')],
    ['two operations in one file', QUERY, GQL + query('PLANT_FIND_BY_ID_QUERY') + query('PLANT_FIND_ALL_QUERY')],
    ['a private operation next to the exported one', QUERY, `${GQL}const OTHER = gql\`query { a }\`;\n${query('PLANT_FIND_BY_ID_QUERY')}`],
    ['a mutation not named after its file', MUTATION, `${GQL}export const CREATE = gql\`mutation { a }\`;\n`],
    ['a fragment not named after its file', FRAGMENT, `${GQL}export const FIELDS = gql\`fragment A on B { id }\`;\n`],
    [
      'two fragments in one file',
      FRAGMENT,
      `${GQL}export const PLANT_FIELDS_FRAGMENT = gql\`fragment A on B { id }\`;\nexport const OTHER_FRAGMENT = gql\`fragment C on D { id }\`;\n`,
    ],
    ['a response not named after its file', RESPONSE, 'export interface IPlant {\n  id: string;\n}\n'],
  ])('errors on %s', async (_case, file, code) => {
    const messages = await contents(file, code);
    expect(messages.length).toBeGreaterThan(0);
    expect(messages.every(([ruleId, severity]) => ruleId === COMPOSITION && severity === 2)).toBe(true);
  });

  it('is off when api does not include graphql', async () => {
    expect(await contents(QUERY, GQL + query('FIND_PLANT'), {})).toEqual([]);
    expect(await contents(REPOSITORY, `${GQL}const FIND = gql\`query { a }\`;\n`, { api: ['rest'] })).toEqual([]);
  });
});

describe('gql outside operation files (DDD-22)', () => {
  const INLINE = `${GQL}const FIND = gql\`query { a }\`;\n`;

  it.each([
    REPOSITORY,
    `${CONTEXT}/presentation/hooks/use-plant/use-plant.hook.ts`,
    `${CONTEXT}/presentation/components/plant-card/plant-card.component.tsx`,
    `${CONTEXT}/domain/enums/locale/locale.enum.ts`,
    'src/index.ts',
  ])('errors in %s', async (file) => {
    expect(await contents(file, INLINE)).toEqual([[OPERATIONS, 2]]);
  });

  it('errors on a gql() call', async () => {
    expect(await contents(REPOSITORY, `${GQL}const FIND = gql('query { a }');\n`)).toEqual([[OPERATIONS, 2]]);
  });

  it('follows the severity option', async () => {
    expect(await contents(REPOSITORY, INLINE, { api: ['graphql'], severity: 'warn' })).toEqual([[OPERATIONS, 1]]);
  });

  it('leaves the backend side of a mixed project alone', async () => {
    const file = `${CONTEXT}/transport/graphql/resolvers/plant/plant.resolver.ts`;
    const options: Options = { api: ['graphql'], drivingLayer: ['transport', 'presentation'] };
    expect(await contents(file, INLINE, options)).toEqual([]);
  });
});
