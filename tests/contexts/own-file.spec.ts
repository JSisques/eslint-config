import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { lintText } from '../helpers/lint.js';
import { ENTRY_POINTS, NO_STRUCTURE } from './entry-points.js';

const ROOT = fileURLToPath(new URL('../fixtures/contexts/valid/', import.meta.url));
const RULE = 'project-structure/independent-modules';
const P = 'contexts/plants';
const S = 'shared';

describe.each(ENTRY_POINTS)('specs and stories import their own file (CTX-3) with %s', (_name, contexts) => {
  const lintImport = async (from: string, specifier: string) =>
    (
      await lintText(
        [...contexts({ root: ROOT }), NO_STRUCTURE],
        `import { value } from '${specifier}';\nexport const copy = value;\n`,
        `src/${from}`,
        ROOT,
      )
    ).filter((message) => message.ruleId === RULE);

  it.each([
    [`${P}/screens/plant-list`, 'plant-list.screen', 'spec.tsx'],
    [`${P}/screens/plant-list`, 'plant-list.screen', 'stories.tsx'],
    [`${P}/layouts/plant`, 'plant.layout', 'spec.tsx'],
    [`${P}/layouts/plant`, 'plant.layout', 'stories.tsx'],
    [`${P}/components/plant-card`, 'plant-card.component', 'spec.tsx'],
    [`${P}/components/plant-card`, 'plant-card.component', 'stories.tsx'],
    [`${P}/providers/plant`, 'plant.provider', 'spec.tsx'],
    [`${P}/hooks/use-plants`, 'use-plants.hook', 'spec.ts'],
    [`${P}/stores/plant`, 'plant.store', 'spec.ts'],
    [`${P}/schemas/plant-create`, 'plant-create.schema', 'spec.ts'],
    [`${P}/utils/format-height`, 'format-height.util', 'spec.ts'],
    [`${P}/api/rest/plant`, 'plant.rest', 'spec.ts'],
    [`${P}/api/graphql/plant`, 'plant.graphql', 'spec.ts'],
    [`${P}/api/grpc-web/plant`, 'plant.grpc-web', 'spec.ts'],
    [`${P}/api/websocket/plant`, 'plant.websocket', 'spec.ts'],
    [`${P}/api/trpc/plant`, 'plant.trpc', 'spec.ts'],
    [`${S}/screens/not-found`, 'not-found.screen', 'spec.tsx'],
    [`${S}/api/rest/session`, 'session.rest', 'spec.ts'],
  ])('allows %s/%s.%s, with ./ and with the alias', async (folder, main, sibling) => {
    const from = `${folder}/${main}.${sibling}`;
    expect(await lintImport(from, `./${main}`)).toEqual([]);
    expect(await lintImport(from, `@/${folder}/${main}`)).toEqual([]);
  });

  it.each([
    ['the spec of a screen', 'another screen', `${P}/screens/plant-list/plant-list.screen.spec.tsx`, `${P}/screens/plant-detail/plant-detail.screen`],
    ['the story of a screen', 'another screen', `${P}/screens/plant-list/plant-list.screen.stories.tsx`, `${P}/screens/plant-detail/plant-detail.screen`],
    ['the spec of a screen', 'a shared screen', `${P}/screens/plant-list/plant-list.screen.spec.tsx`, `${S}/screens/not-found/not-found.screen`],
    ['the spec of a component', 'a layout', `${P}/components/plant-card/plant-card.component.spec.tsx`, `${P}/layouts/plant/plant.layout`],
    ['the spec of a component', 'api', `${P}/components/plant-card/plant-card.component.spec.tsx`, `${P}/api/rest/plant/plant.rest`],
    ['a screen', 'another screen', `${P}/screens/plant-list/plant-list.screen.tsx`, `${P}/screens/plant-detail/plant-detail.screen`],
  ])('errors when %s imports %s', async (_from, _to, from, to) => {
    const messages = await lintImport(from, `@/${to}`);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toMatch(/CTX-3/);
  });
});
