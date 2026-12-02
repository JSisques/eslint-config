import { fileURLToPath } from 'node:url';

import { projectStructureParser } from 'eslint-plugin-project-structure';
import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/ddd/presentation/', import.meta.url));
const VALID = `${FIXTURES}valid`;
const INVALID = `${FIXTURES}invalid`;
const P = 'src/contexts/plants/presentation';
const RULE = 'project-structure/folder-structure';

/** `.astro` files need their own parser; folder-structure only reads the path, so lint them as TS-free text. */
const lintIn = async (root: string, file: string) =>
  (
    await lintText(ddd({ drivingLayer: 'presentation', root }), file.endsWith('.astro') ? '' : 'export {};\n', file, root)
  ).filter((message) => message.ruleId === RULE);

describe('.astro files (ASTRO-4)', () => {
  it('warns on an .astro component without its spec, given an .astro parser', async () => {
    const file = `${P}/components/plant-tag/plant-tag.component.astro`;
    // Stand-in for eslint-plugin-astro's parser: ddd never sets a parser for .astro files.
    const astroParser = { files: ['**/*.astro'], languageOptions: { parser: projectStructureParser as never } };
    const messages = await lintText([astroParser, ...ddd({ drivingLayer: 'presentation', root: INVALID })], '', file, INVALID);
    expect(messages.filter((message) => message.ruleId === RULE)).toHaveLength(1);
  });
});

describe('presentation folders and suffixes (DDD-27, DDD-28, REACT-2, ASTRO-4)', () => {
  it.each([
    `${P}/components/plant-card/plant-card.component.tsx`,
    `${P}/components/plant-card/plant-card.component.spec.tsx`,
    `${P}/components/plant-card/plant-card.component.stories.tsx`,
    `${P}/components/plant-badge/plant-badge.component.spec.ts`,
    `${P}/screens/plant-list/plant-list.screen.tsx`,
    `${P}/layouts/plant/plant.layout.spec.ts`,
    `${P}/providers/plant/plant.provider.tsx`,
    `${P}/hooks/use-plants/use-plants.hook.ts`,
    `${P}/stores/plant/plant.store.ts`,
    'src/shared/presentation/layouts/root/root.layout.tsx',
  ])('accepts %s', async (file) => {
    expect(await lintIn(VALID, file)).toEqual([]);
  });

  it.each([
    ['DDD-27: grouping folder outside the list', `${P}/widgets/plant-card/plant-card.component.tsx`],
    ['DDD-28: main file without its kind suffix', `${P}/components/plant-card/plant-card.tsx`],
    ['REACT-2: .tsx component without its story', `${P}/components/plant-row/plant-row.component.tsx`],
    ['DDD-28: hook folder without the use- prefix', `${P}/hooks/plants/plants.hook.ts`],
    ['REACT-2: store without its spec', `${P}/stores/plant/plant.store.ts`],
  ])('warns on %s', async (_case, file) => {
    expect(await lintIn(INVALID, file)).toHaveLength(1);
  });
});
