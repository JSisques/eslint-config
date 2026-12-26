import { fileURLToPath } from 'node:url';

import { projectStructureParser } from 'eslint-plugin-project-structure';
import { describe, expect, it } from 'vitest';

import { contexts } from '../../src/react.js';
import { lintText } from '../helpers/lint.js';
import { ENTRY_POINTS } from './entry-points.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/contexts/', import.meta.url));
const VALID = `${FIXTURES}valid`;
const MISSING = `${FIXTURES}missing`;
const P = 'src/contexts/plants';
const RULE = 'project-structure/folder-structure';

/** `.astro` files need their own parser; folder-structure only reads the path, so lint them as TS-free text. */
const lintIn = async (root: string, file: string, factory: typeof contexts = contexts) =>
  (await lintText(factory({ root }), file.endsWith('.astro') ? '' : 'export {};\n', file, root)).filter(
    (message) => message.ruleId === RULE,
  );

describe.each(ENTRY_POINTS)('folders of a frontend (CTX-2, CTX-4) with %s', (_name, factory) => {
  it.each([
    'src/main.tsx',
    'src/core/http/client.ts',
    `${P}/components/plant-card/plant-card.component.tsx`,
    `${P}/components/plant-card/plant-card.component.spec.tsx`,
    `${P}/components/plant-card/plant-card.component.stories.tsx`,
    `${P}/components/plant-badge/plant-badge.component.spec.ts`,
    `${P}/screens/plant-list/plant-list.screen.tsx`,
    `${P}/layouts/plant/plant.layout.tsx`,
    `${P}/providers/plant/plant.provider.tsx`,
    `${P}/hooks/use-plants/use-plants.hook.ts`,
    `${P}/stores/plant/plant.store.ts`,
    `${P}/schemas/plant-create/plant-create.schema.ts`,
    `${P}/utils/format-height/format-height.util.ts`,
    `${P}/api/rest/plant/plant.rest.ts`,
    `${P}/api/rest/plant/plant.rest.spec.ts`,
    `${P}/api/graphql/plant/plant.graphql.ts`,
    `${P}/api/grpc-web/plant/plant.grpc-web.ts`,
    `${P}/api/websocket/plant/plant.websocket.ts`,
    `${P}/api/trpc/plant/plant.trpc.ts`,
    `${P}/api/graphql/queries/plant-find/plant-find.graphql-query.ts`,
    `${P}/api/graphql/mutations/plant-find/plant-find.graphql-mutation.ts`,
    `${P}/api/graphql/fragments/plant-fields/plant-fields.graphql-fragment.ts`,
    'src/shared/layouts/root/root.layout.tsx',
    'src/shared/api/rest/session/session.rest.ts',
  ])('accepts %s', async (file) => {
    expect(await lintIn(VALID, file, factory)).toEqual([]);
  });

  it.each(['domain', 'application', 'infrastructure', 'presentation', 'widgets', 'constants'])(
    'errors on the folder %s/, outside the list',
    async (folder) => {
      expect(await lintIn(VALID, `${P}/${folder}/x/x.ts`, factory)).toHaveLength(1);
      expect(await lintIn(VALID, `src/shared/${folder}/x/x.ts`, factory)).toHaveLength(1);
    },
  );
});

describe('closed tree of a frontend (CTX-2, CTX-5, CTX-6)', () => {
  it.each([
    ['a folder of src outside the list', 'src/utils/x.ts'],
    ['a file directly in contexts', 'src/contexts/index.ts'],
    ['a file directly in a context', `${P}/index.ts`],
    ['a file directly in shared', 'src/shared/index.ts'],
    ['a main file without its suffix', `${P}/components/plant-card/plant-card.tsx`],
    ['a hook without the use- prefix', `${P}/hooks/plants/plants.hook.ts`],
    ['a .ts file in i18n', `${P}/i18n/en.ts`],
    ['a folder in i18n', `${P}/i18n/en/en.ts`],
    ['a protocol outside the list', `${P}/api/soap/plant/plant.soap.ts`],
    ['a file directly in api', `${P}/api/plant.api.ts`],
    ['a file without its own folder', `${P}/api/rest/plant.rest.ts`],
    ['another technology than the folder', `${P}/api/rest/plant/plant.graphql.ts`],
    ['responses under api', `${P}/api/rest/responses/plant/plant.rest-response.ts`],
    ['responses under graphql', `${P}/api/graphql/responses/plant/plant.graphql-response.ts`],
    ['a main file named like a reserved folder', `${P}/api/graphql/queries/queries.graphql.ts`],
    ['a main file in a reserved folder', `${P}/api/graphql/fragments/fragments.graphql.ts`],
    ['a mutation under queries', `${P}/api/graphql/queries/plant-find/plant-find.graphql-mutation.ts`],
    ['a spec of a document', `${P}/api/graphql/queries/plant-find/plant-find.graphql-query.spec.ts`],
    ['a query without {entity}-{action}', `${P}/api/graphql/queries/find/find.graphql-query.ts`],
    ['documents under rest', `${P}/api/rest/queries/plant-find/plant-find.graphql-query.ts`],
  ])('errors on %s', async (_case, file) => {
    expect((await lintIn(VALID, file)).length).toBeGreaterThan(0);
  });
});

describe('required files (CTX-4)', () => {
  it.each([
    ['a component without its story', 'components/plant-row/plant-row.component.tsx', '.component.stories.tsx'],
    ['a screen without its story', 'screens/plant-list/plant-list.screen.tsx', '.screen.stories.tsx'],
    ['a layout without its spec', 'layouts/plant/plant.layout.tsx', '.layout.spec.tsx'],
    ['a provider without its spec', 'providers/session/session.provider.tsx', '.provider.spec.tsx'],
    ['a hook without its spec', 'hooks/use-plants/use-plants.hook.ts', '.hook.spec.ts'],
    ['a store without its spec', 'stores/plant/plant.store.ts', '.store.spec.ts'],
    ['a schema without its spec', 'schemas/plant-create/plant-create.schema.ts', '.schema.spec.ts'],
    ['a util without its spec', 'utils/format-height/format-height.util.ts', '.util.spec.ts'],
    ['a rest file without its spec', 'api/rest/plant/plant.rest.ts', '.rest.spec.ts'],
    ['a trpc file without its spec', 'api/trpc/plant/plant.trpc.ts', '.trpc.spec.ts'],
    ['a graphql file without its spec', 'api/graphql/plant/plant.graphql.ts', '.graphql.spec.ts'],
    ['a hook spec without its hook', 'hooks/use-only-spec/use-only-spec.hook.spec.ts', '/use-only-spec.hook.ts'],
    ['a store spec without its store', 'stores/only-spec/only-spec.store.spec.ts', '/only-spec.store.ts'],
    ['a provider spec without its provider', 'providers/only-spec/only-spec.provider.spec.tsx', '/only-spec.provider.tsx'],
    ['an api spec without its file', 'api/websocket/only-spec/only-spec.websocket.spec.ts', '/only-spec.websocket.ts'],
  ])('errors on %s', async (_case, file, missing) => {
    const messages = await lintIn(MISSING, `${P}/${file}`);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain(missing);
  });

  it('requires only a spec next to an .astro file, given an .astro parser', async () => {
    const file = `${P}/components/plant-tag/plant-tag.component.astro`;
    // Stand-in for eslint-plugin-astro's parser: contexts never sets a parser for .astro files.
    const astroParser = { files: ['**/*.astro'], languageOptions: { parser: projectStructureParser as never } };
    const messages = await lintText([astroParser, ...contexts({ root: MISSING })], '', file, MISSING);
    expect(messages.filter((message) => message.ruleId === RULE)).toHaveLength(1);
  });

  it('has no .astro providers', async () => {
    expect((await lintIn(MISSING, `${P}/providers/plant/plant.provider.astro`)).length).toBeGreaterThan(0);
  });
});

describe('severity of the folders (S7)', () => {
  it('follows the severity option', async () => {
    const messages = await lintText(contexts({ root: VALID, severity: 'warn' }), 'export {};\n', `${P}/domain/x/x.ts`, VALID);
    expect(messages.filter((message) => message.ruleId === RULE).map(({ severity }) => severity)).toEqual([1]);
  });
});
