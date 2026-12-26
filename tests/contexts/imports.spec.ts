import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { contexts as astroContexts } from '../../src/astro.js';
import { contexts as nextjsContexts } from '../../src/nextjs.js';
import { contexts } from '../../src/react.js';
import { lintText } from '../helpers/lint.js';
import { ENTRY_POINTS, NO_STRUCTURE } from './entry-points.js';

const ROOT = fileURLToPath(new URL('../fixtures/contexts/valid/', import.meta.url));
const RULE = 'project-structure/independent-modules';
const P = 'contexts/plants';

/** A file of each kind, in the own context, `shared` and another context. */
const inBase = (base: string, names: Record<string, string>) => ({
  api: `${base}/api/rest/${names['api']}/${names['api']}.rest.ts`,
  components: `${base}/components/${names['component']}/${names['component']}.component.tsx`,
  screens: `${base}/screens/${names['screen']}/${names['screen']}.screen.tsx`,
  layouts: `${base}/layouts/${names['layout']}/${names['layout']}.layout.tsx`,
  hooks: `${base}/hooks/use-${names['hook']}/use-${names['hook']}.hook.ts`,
  stores: `${base}/stores/${names['store']}/${names['store']}.store.ts`,
  providers: `${base}/providers/${names['store']}/${names['store']}.provider.tsx`,
  schemas: `${base}/schemas/${names['schema']}/${names['schema']}.schema.ts`,
  utils: `${base}/utils/${names['util']}/${names['util']}.util.ts`,
  i18n: `${base}/i18n/en.json`,
});
const OWN = inBase(P, { api: 'plant', component: 'plant-card', screen: 'plant-list', layout: 'plant', hook: 'plants', store: 'plant', schema: 'plant-create', util: 'format-height' });
const SECOND = inBase(P, { api: 'plant', component: 'plant-badge', screen: 'plant-detail', layout: 'garden', hook: 'plant', store: 'garden', schema: 'plant-edit', util: 'format-date' });
const SHARED = inBase('shared', { api: 'session', component: 'button', screen: 'not-found', layout: 'root', hook: 'theme', store: 'theme', schema: 'email', util: 'format-name' });
const OTHER = inBase('contexts/qr', { api: 'qr', component: 'qr-code', screen: 'qr-list', layout: 'qr', hook: 'qr', store: 'qr', schema: 'qr-create', util: 'format-qr' });

type Kind = keyof typeof OWN;
type ImportKind = Exclude<Kind, 'i18n'>;

/** The table of the issue (CTX-3). */
const TABLE: Record<ImportKind, Kind[]> = {
  api: ['utils'],
  components: ['components', 'hooks', 'schemas', 'utils'],
  screens: ['components', 'layouts', 'hooks', 'stores', 'providers', 'schemas', 'utils', 'i18n'],
  layouts: ['components', 'hooks', 'providers', 'utils'],
  hooks: ['api', 'hooks', 'stores', 'schemas', 'utils'],
  stores: ['api', 'utils'],
  providers: ['hooks', 'stores', 'utils'],
  schemas: ['utils'],
  utils: ['utils'],
};

const CASES = (Object.keys(TABLE) as ImportKind[]).flatMap((from) =>
  (Object.keys(OWN) as Kind[]).map((to) => [from, to, TABLE[from].includes(to)] as const),
);

const lintImport = async (from: string, to: string, factory: typeof contexts = contexts, type = '') => {
  const statement = to.startsWith('.') || !to.includes('/') ? to : `@/${to.replace(/\.tsx?$/, '')}`;
  const messages = await lintText(
    [...factory({ root: ROOT }), NO_STRUCTURE],
    `import ${type}{ value } from '${statement}';\nexport ${type}{ value };\n`,
    `src/${from}`,
    ROOT,
  );
  return messages.filter((message) => message.ruleId === RULE);
};

const core = 'core/http/client.ts';

describe.each(ENTRY_POINTS)('the table of imports (CTX-3) with %s', (_name, factory) => {
  it.each(CASES)('%s importing %s of its context and of shared: %s', async (from, to, allowed) => {
    // Another file than the importer, so a kind that imports itself is not importing its own file.
    const expected = allowed ? 0 : 1;
    expect(await lintImport(OWN[from], SECOND[to], factory)).toHaveLength(expected);
    expect(await lintImport(OWN[from], SHARED[to], factory)).toHaveLength(expected);
  });

  it.each(Object.keys(TABLE) as ImportKind[])('%s imports src/core and packages', async (from) => {
    expect(await lintImport(OWN[from], core, factory)).toEqual([]);
    expect(await lintImport(SHARED[from], core, factory)).toEqual([]);
    expect(await lintImport(OWN[from], 'typescript', factory)).toEqual([]);
  });

  it.each(Object.keys(TABLE) as ImportKind[])('%s never imports another context, also with import type', async (from) => {
    for (const to of Object.keys(OWN) as Kind[]) {
      expect(await lintImport(OWN[from], OTHER[to], factory)).toHaveLength(1);
    }
    const allowed = TABLE[from][0] as Kind;
    expect(await lintImport(OWN[from], OTHER[allowed], factory, 'type ')).toHaveLength(1);
    expect(await lintImport(SHARED[from], OWN[allowed], factory)).toHaveLength(1);
  });

  it('src/core only imports src/core', async () => {
    expect(await lintImport(core, 'core/languages/languages.ts', factory)).toEqual([]);
    expect(await lintImport(core, SHARED.utils, factory)).toHaveLength(1);
    expect(await lintImport(core, OWN.utils, factory)).toHaveLength(1);
  });

  it('only the files directly in src/ import anything', async () => {
    expect(await lintImport('main.tsx', OWN.screens, factory)).toEqual([]);
  });
});

describe('api and GraphQL documents (CTX-6)', () => {
  const graphql = `${P}/api/graphql/plant/plant.graphql.ts`;
  const query = `${P}/api/graphql/queries/plant-find/plant-find.graphql-query.ts`;
  const mutation = `${P}/api/graphql/mutations/plant-find/plant-find.graphql-mutation.ts`;
  const fragment = `${P}/api/graphql/fragments/plant-fields/plant-fields.graphql-fragment.ts`;
  const sharedQuery = 'shared/api/graphql/queries/session-find/session-find.graphql-query.ts';
  const sharedFragment = 'shared/api/graphql/fragments/session-fields/session-fields.graphql-fragment.ts';
  const technologies = ['graphql', 'grpc-web', 'websocket', 'trpc'].map((t) => `${P}/api/${t}/plant/plant.${t}.ts`);

  it.each(technologies)('hooks and stores import %s', async (file) => {
    expect(await lintImport(OWN.hooks, file)).toEqual([]);
    expect(await lintImport(OWN.stores, file)).toEqual([]);
    expect(await lintImport(OWN.components, file)).toHaveLength(1);
    expect(await lintImport(OWN.screens, file)).toHaveLength(1);
  });

  it.each([query, mutation, fragment, sharedQuery, sharedFragment])(
    'the graphql file imports the document %s, hooks and stores do not',
    async (document) => {
      expect(await lintImport(graphql, document)).toEqual([]);
      expect(await lintImport(OWN.api, document)).toHaveLength(1);
      expect(await lintImport(OWN.hooks, document)).toHaveLength(1);
      expect(await lintImport(OWN.stores, document)).toHaveLength(1);
    },
  );

  it('documents import fragments and core only', async () => {
    expect(await lintImport(query, fragment)).toEqual([]);
    expect(await lintImport(query, sharedFragment)).toEqual([]);
    expect(await lintImport(fragment, sharedFragment)).toEqual([]);
    expect(await lintImport(query, core)).toEqual([]);
    expect(await lintImport(query, OWN.utils)).toHaveLength(1);
    expect(await lintImport(query, sharedQuery)).toHaveLength(1);
    expect(await lintImport(query, graphql)).toHaveLength(1);
  });

  it('main files do not import each other', async () => {
    expect(await lintImport(OWN.api, graphql)).toHaveLength(1);
    expect(await lintImport(OWN.api, SHARED.api)).toHaveLength(1);
  });

  it('names the rule in its message', async () => {
    const [message] = await lintImport(OWN.components, OWN.api);
    expect(message?.message).toMatch(/CTX-3/);
  });
});

describe('framework routes (CTX-3)', () => {
  const PAGE = 'app/page.tsx';

  it.each([OWN.screens, OWN.layouts, SHARED.screens, SHARED.layouts])('app/ imports %s', async (file) => {
    expect(await lintImport(PAGE, file, nextjsContexts)).toEqual([]);
  });

  it.each([OWN.components, OWN.hooks, OWN.api, OWN.i18n])('app/ does not import %s', async (file) => {
    expect(await lintImport(PAGE, file, nextjsContexts)).toHaveLength(1);
  });

  it('limits only the .astro pages of Astro', async () => {
    expect(await lintImport('pages/api/plants.ts', OWN.api, astroContexts)).toEqual([]);
  });
});

describe('severity (S7)', () => {
  it('follows the severity option', async () => {
    const messages = await lintText(
      [...contexts({ root: ROOT, severity: 'warn' }), NO_STRUCTURE],
      `import { value } from '@/${OTHER.utils.replace('.ts', '')}';\nexport { value };\n`,
      `src/${OWN.components}`,
      ROOT,
    );
    expect(messages.map(({ severity }) => severity)).not.toContain(2);
    expect(messages.map(({ ruleId }) => ruleId)).toContain(RULE);
  });
});
