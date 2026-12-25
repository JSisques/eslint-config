import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import type { Linter } from 'eslint';

import astro, { ddd } from '../src/astro.js';
import react from '../src/react.js';
import { lintText } from './helpers/lint.js';

const ROOT = fileURLToPath(new URL('./fixtures/astro/', import.meta.url));
const PAGE = 'src/pages/index.astro';
const COMPONENT = 'src/contexts/plants/presentation/components/plant-card/plant-card.component.astro';
const REACT_ISLAND = 'src/contexts/plants/presentation/components/plant-row/plant-row.component.tsx';
const MODULES = 'project-structure/independent-modules';

const lint = async (config: Linter.Config[], file: string, code: string) =>
  (await lintText(config, code, file, ROOT)).map((message) => [message.ruleId, message.severity, message.message]);

const ruleIds = async (config: Linter.Config[], file: string, code: string) =>
  (await lint(config, file, code)).map(([ruleId, severity]) => [ruleId, severity]);

describe('astro entry point', () => {
  it('includes base for TypeScript files (D3)', async () => {
    expect(await ruleIds(astro(), 'src/core/x.ts', 'export interface Plant { id: string }\n')).toContainEqual([
      '@typescript-eslint/naming-convention',
      2,
    ]);
  });

  it('parses .astro files with the astro parser (ASTRO-6)', async () => {
    const messages = await lint(astro(), COMPONENT, '---\nconst title: string = "Plants";\n---\n<h1>{title}</h1>\n');
    expect(messages.filter(([ruleId]) => ruleId === null)).toEqual([]);
  });

  it('applies jsx-a11y-recommended to .astro files (ASTRO-6)', async () => {
    expect(await ruleIds(astro(), COMPONENT, '<img src="a.png" />\n')).toContainEqual(['astro/jsx-a11y/alt-text', 2]);
  });

  it('applies the astro recommended preset (ASTRO-6)', async () => {
    expect(await ruleIds(astro(), COMPONENT, '<div set:html="a" set:text="b"></div>\n')).toContainEqual([
      'astro/no-conflict-set-directives',
      2,
    ]);
  });

  it('includes nothing from React (ASTRO-1)', () => {
    const plugins = astro().flatMap((config) => Object.keys(config.plugins ?? {}));
    expect(plugins.filter((name) => name.startsWith('react') || name === 'jsx-a11y')).toEqual([]);
  });

  it('composes with react for islands without breaking either parser (ASTRO-1)', async () => {
    const composed = [...astro(), ...react()];
    const astroMessages = await lint(composed, COMPONENT, '---\nconst title: string = "Plants";\n---\n<img src="a.png" />\n');
    expect(astroMessages.filter(([ruleId]) => ruleId === null)).toEqual([]);
    expect(astroMessages.map(([ruleId]) => ruleId)).toContain('astro/jsx-a11y/alt-text');
    expect(await ruleIds(composed, REACT_ISLAND, 'export const Photo = () => <img src="a.png" />;\n')).toContainEqual([
      'jsx-a11y/alt-text',
      2,
    ]);
  });

  it('re-exports ddd preconfigured with drivingLayer presentation (ASTRO-2)', () => {
    const settings = ddd({ root: ROOT }).find((config) => config.settings?.['jsisques'])?.settings;
    expect(settings?.['jsisques']).toEqual({ drivingLayer: 'presentation' });
  });

  it('errors on gql in .astro frontmatter when api includes graphql (DDD-22)', async () => {
    const config = [...astro(), ...ddd({ root: ROOT, api: ['graphql'] })];
    const code = "---\nimport { gql } from 'graphql-tag';\nconst FIND = gql`query { a }`;\n---\n<p>{FIND}</p>\n";
    expect((await ruleIds(config, COMPONENT, code)).filter(([ruleId]) => ruleId === 'jsisques/no-inline-graphql')).toEqual([
      ['jsisques/no-inline-graphql', 2],
    ]);
  });

  describe('ASTRO-5: .astro pages only import presentation screens and layouts', () => {
    const config = [...astro(), ...ddd({ root: ROOT })];

    it('allows a page importing a screen', async () => {
      const code = "---\nimport Screen from '../contexts/plants/presentation/screens/plant-list/plant-list.screen.astro';\n---\n<Screen />\n";
      expect((await ruleIds(config, PAGE, code)).filter(([ruleId]) => ruleId === MODULES)).toEqual([]);
    });

    it('errors when a page imports a component', async () => {
      const code = "---\nimport Card from '../contexts/plants/presentation/components/plant-card/plant-card.component.astro';\n---\n<Card />\n";
      expect((await ruleIds(config, PAGE, code)).filter(([ruleId]) => ruleId === MODULES)).toEqual([[MODULES, 2]]);
    });

    it('applies DDD-29 to .astro components', async () => {
      const code = "---\nimport { value } from '../../../../application/queries/plant-find-all/plant-find-all.query';\n---\n<p>{value}</p>\n";
      expect((await ruleIds(config, COMPONENT, code)).filter(([ruleId]) => ruleId === MODULES)).toEqual([[MODULES, 2]]);
    });

    it('applies DDD-30 to .astro screens', async () => {
      const screen = 'src/contexts/plants/presentation/screens/plant-list/plant-list.screen.astro';
      const code = "---\nimport Card from '../../components/plant-card/plant-card.component.astro';\n---\n<Card />\n";
      expect((await ruleIds(config, screen, code)).filter(([ruleId]) => ruleId === MODULES)).toEqual([]);
    });

    it('allows the spec of an .astro screen importing it (DDD-30)', async () => {
      const spec = 'src/contexts/plants/presentation/screens/plant-list/plant-list.screen.spec.ts';
      const code = "import Screen from './plant-list.screen.astro';\nexport const copy = Screen;\n";
      expect((await ruleIds(config, spec, code)).filter(([ruleId]) => ruleId === MODULES)).toEqual([]);
    });

    it('leaves endpoints alone until Q9 is decided', async () => {
      const code = "import { value } from '../../contexts/plants/application/queries/plant-find-all/plant-find-all.query';\nexport const GET = () => value;\n";
      expect((await ruleIds(config, 'src/pages/api/plants.ts', code)).filter(([ruleId]) => ruleId === MODULES)).toEqual([]);
    });
  });
});
