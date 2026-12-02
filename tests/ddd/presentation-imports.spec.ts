import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/imports/presentation/', import.meta.url));
const RULE = 'project-structure/independent-modules';
const P = 'src/contexts/plants/presentation';

const FILES = {
  screen: `${P}/screens/plant-list/plant-list.screen.tsx`,
  layout: `${P}/layouts/plant/plant.layout.tsx`,
  component: `${P}/components/plant-card/plant-card.component.tsx`,
  otherComponent: `${P}/components/plant-badge/plant-badge.component.tsx`,
  hook: `${P}/hooks/use-plants/use-plants.hook.ts`,
  otherHook: `${P}/hooks/use-plant/use-plant.hook.ts`,
  provider: `${P}/providers/plant/plant.provider.tsx`,
  store: `${P}/stores/plant/plant.store.ts`,
  application: 'src/contexts/plants/application/queries/plant-find-all/plant-find-all.query.ts',
  viewModel: 'src/contexts/plants/domain/view-models/plant/plant.view-model.ts',
  sharedComponent: 'src/shared/presentation/components/button/button.component.tsx',
};
type File = keyof typeof FILES;

async function lintImport(from: File, to: File) {
  const depth = FILES[from].split('/').length - 1;
  const specifier = `${'../'.repeat(depth)}${FILES[to].replace(/\.tsx?$/, '')}`;
  const messages = await lintText(
    ddd({ drivingLayer: 'presentation', root: ROOT }),
    `import { value } from '${specifier}';\nexport const copy = value;\n`,
    FILES[from],
    ROOT,
  );
  return messages.filter((message) => message.ruleId === RULE);
}

describe('presentation imports (DDD-29, DDD-30)', () => {
  it.each<[File, File]>([
    ['screen', 'layout'],
    ['screen', 'component'],
    ['screen', 'hook'],
    ['screen', 'store'],
    ['screen', 'provider'],
    ['screen', 'sharedComponent'],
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
