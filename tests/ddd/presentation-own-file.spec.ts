import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd as astroDdd } from '../../src/astro.js';
import { ddd as nextjsDdd } from '../../src/nextjs.js';
import { ddd as reactDdd } from '../../src/react.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/imports/presentation/', import.meta.url));
const RULE = 'project-structure/independent-modules';
const P = 'contexts/plants/presentation';
const S = 'shared/presentation';

const ENTRY_POINTS = [
  ['react', reactDdd],
  ['nextjs', nextjsDdd],
  ['astro', astroDdd],
] as const;

describe.each(ENTRY_POINTS)('specs and stories import their own file (DDD-30, REACT-2) with %s', (_name, ddd) => {
  const lintImport = async (from: string, specifier: string) =>
    (
      await lintText(
        ddd({ root: ROOT }),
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
    [`${P}/stores/plant`, 'plant.store', 'spec.ts'],
    [`${P}/providers/plant`, 'plant.provider', 'spec.tsx'],
    [`${P}/components/plant-card`, 'plant-card.component', 'spec.tsx'],
    [`${P}/hooks/use-plants`, 'use-plants.hook', 'spec.ts'],
    [`${S}/screens/not-found`, 'not-found.screen', 'spec.tsx'],
    [`${S}/screens/not-found`, 'not-found.screen', 'stories.tsx'],
    [`${S}/layouts/root`, 'root.layout', 'spec.tsx'],
    [`${S}/layouts/root`, 'root.layout', 'stories.tsx'],
    [`${S}/stores/theme`, 'theme.store', 'spec.ts'],
    [`${S}/providers/theme`, 'theme.provider', 'spec.tsx'],
  ])('allows %s/%s.%s, with ./ and with the alias', async (folder, main, sibling) => {
    const from = `${folder}/${main}.${sibling}`;
    expect(await lintImport(from, `./${main}`)).toEqual([]);
    expect(await lintImport(from, `@/${folder}/${main}`)).toEqual([]);
  });

  it.each([
    ['the spec of a screen', 'another screen', `${P}/screens/plant-list/plant-list.screen.spec.tsx`, `${P}/screens/plant-detail/plant-detail.screen`],
    ['the story of a screen', 'another screen', `${P}/screens/plant-list/plant-list.screen.stories.tsx`, `${P}/screens/plant-detail/plant-detail.screen`],
    ['the spec of a layout', 'another layout', `${P}/layouts/plant/plant.layout.spec.tsx`, `${P}/layouts/garden/garden.layout`],
    ['the spec of a store', 'another store', `${P}/stores/plant/plant.store.spec.ts`, `${P}/stores/garden/garden.store`],
    ['the spec of a provider', 'another provider', `${P}/providers/plant/plant.provider.spec.tsx`, `${P}/providers/garden/garden.provider`],
    ['the spec of a screen', 'a shared screen', `${P}/screens/plant-list/plant-list.screen.spec.tsx`, `${S}/screens/not-found/not-found.screen`],
    ['the spec of a component', 'a screen', `${P}/components/plant-card/plant-card.component.spec.tsx`, `${P}/screens/plant-list/plant-list.screen`],
    ['the spec of a component', 'a layout', `${P}/components/plant-card/plant-card.component.spec.tsx`, `${P}/layouts/plant/plant.layout`],
    ['the spec of a component', 'a store', `${P}/components/plant-card/plant-card.component.spec.tsx`, `${P}/stores/plant/plant.store`],
    ['a screen', 'another screen', `${P}/screens/plant-list/plant-list.screen.tsx`, `${P}/screens/plant-detail/plant-detail.screen`],
    ['a file next to a screen', 'that screen', `${P}/screens/plant-list/plant-list.helper.ts`, `${P}/screens/plant-list/plant-list.screen`],
  ])('errors when %s imports %s', async (_from, _to, from, to) => {
    const messages = await lintImport(from, `@/${to}`);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toMatch(/DDD-30/);
  });

  it('keeps the rest of the imports of the kind in its spec', async () => {
    const spec = `${P}/screens/plant-list/plant-list.screen.spec.tsx`;
    expect(await lintImport(spec, `@/${P}/components/plant-card/plant-card.component`)).toEqual([]);
    expect(await lintImport(spec, '@/contexts/plants/application/queries/plant-find-all/plant-find-all.query')).toHaveLength(1);
  });
});
