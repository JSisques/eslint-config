import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/imports/library-presentation/', import.meta.url));
const RULE = 'project-structure/independent-modules';
const P = 'src/presentation';

const FILES = {
  screen: `${P}/screens/plant-list/plant-list.screen.tsx`,
  layout: `${P}/layouts/plant/plant.layout.tsx`,
  component: `${P}/components/plant-card/plant-card.component.tsx`,
  otherComponent: `${P}/components/plant-badge/plant-badge.component.tsx`,
  hook: `${P}/hooks/use-plants/use-plants.hook.ts`,
  otherHook: `${P}/hooks/use-plant/use-plant.hook.ts`,
  provider: `${P}/providers/plant/plant.provider.tsx`,
  store: `${P}/stores/plant/plant.store.ts`,
  application: 'src/application/queries/plant-find-all/plant-find-all.query.ts',
  viewModel: 'src/domain/view-models/plant/plant.view-model.ts',
};
type File = keyof typeof FILES;

async function lintImport(from: File, to: File) {
  const depth = FILES[from].split('/').length - 1;
  const specifier = `${'../'.repeat(depth)}${FILES[to].replace(/\.tsx?$/, '')}`;
  const messages = await lintText(
    ddd({ layout: 'library', drivingLayer: 'presentation', root: ROOT }),
    `import { value } from '${specifier}';\nexport const copy = value;\n`,
    FILES[from],
    ROOT,
  );
  return messages.filter((message) => message.ruleId === RULE);
}

describe('presentation imports of a library (DDD-29, DDD-30)', () => {
  it.each<[File, File]>([
    ['screen', 'layout'],
    ['screen', 'component'],
    ['screen', 'hook'],
    ['screen', 'store'],
    ['screen', 'provider'],
    ['layout', 'component'],
    ['layout', 'hook'],
    ['layout', 'provider'],
    ['component', 'otherComponent'],
    ['component', 'hook'],
    ['component', 'viewModel'],
    ['hook', 'otherHook'],
    ['hook', 'store'],
    ['hook', 'application'],
    ['provider', 'hook'],
    ['provider', 'store'],
    ['store', 'application'],
  ])('allows %s importing %s', async (from, to) => {
    expect(await lintImport(from, to)).toEqual([]);
  });

  it.each<[File, File]>([
    ['component', 'application'],
    ['screen', 'application'],
    ['layout', 'application'],
    ['provider', 'application'],
    ['component', 'screen'],
    ['layout', 'screen'],
    ['component', 'layout'],
    ['component', 'store'],
    ['hook', 'component'],
    ['store', 'hook'],
    ['provider', 'component'],
  ])('warns when %s imports %s', async (from, to) => {
    expect(await lintImport(from, to)).toHaveLength(1);
  });
});

describe('specs and stories of a library import their own file (DDD-30, REACT-2)', () => {
  const lintImport = async (from: string, specifier: string) =>
    (
      await lintText(
        ddd({ layout: 'library', drivingLayer: 'presentation', root: ROOT }),
        `import { value } from '${specifier}';\nexport const copy = value;\n`,
        `${P}/${from}`,
        ROOT,
      )
    ).filter((message) => message.ruleId === RULE);

  it.each([
    ['screens/plant-list', 'plant-list.screen', 'spec.tsx'],
    ['screens/plant-list', 'plant-list.screen', 'stories.tsx'],
    ['layouts/plant', 'plant.layout', 'spec.tsx'],
    ['layouts/plant', 'plant.layout', 'stories.tsx'],
    ['stores/plant', 'plant.store', 'spec.ts'],
    ['providers/plant', 'plant.provider', 'spec.tsx'],
    ['components/plant-card', 'plant-card.component', 'spec.tsx'],
    ['hooks/use-plants', 'use-plants.hook', 'spec.ts'],
  ])('allows %s/%s.%s, with ./ and with the alias', async (folder, main, sibling) => {
    const from = `${folder}/${main}.${sibling}`;
    expect(await lintImport(from, `./${main}`)).toEqual([]);
    expect(await lintImport(from, `@/presentation/${folder}/${main}`)).toEqual([]);
  });

  it.each([
    ['screens/plant-list/plant-list.screen.spec.tsx', 'screens/plant-detail/plant-detail.screen'],
    ['screens/plant-list/plant-list.screen.stories.tsx', 'screens/plant-detail/plant-detail.screen'],
    ['layouts/plant/plant.layout.spec.tsx', 'layouts/garden/garden.layout'],
    ['stores/plant/plant.store.spec.ts', 'stores/garden/garden.store'],
    ['providers/plant/plant.provider.spec.tsx', 'providers/garden/garden.provider'],
    ['components/plant-card/plant-card.component.spec.tsx', 'screens/plant-list/plant-list.screen'],
    ['screens/plant-list/plant-list.screen.tsx', 'screens/plant-detail/plant-detail.screen'],
    ['screens/plant-list/plant-list.helper.ts', 'screens/plant-list/plant-list.screen'],
  ])('errors when %s imports %s', async (from, to) => {
    const messages = await lintImport(from, `@/presentation/${to}`);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toMatch(/DDD-30/);
  });
});
