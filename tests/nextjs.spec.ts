import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import nextjs, { ddd } from '../src/nextjs.js';
import { lintText } from './helpers/lint.js';

const ROOT = fileURLToPath(new URL('./fixtures/nextjs/', import.meta.url));
const PAGE = 'src/app/plants/page.tsx';
const ROOT_LAYOUT = 'src/app/layout.tsx';
const MODULES = 'project-structure/independent-modules';
const STRUCTURE = 'project-structure/folder-structure';

const lint = async (file: string, code: string) =>
  (await lintText([...nextjs(), ...ddd({ root: ROOT })], code, file, ROOT)).map((message) => [message.ruleId, message.severity]);

const ruleMessages = async (file: string, code: string, rule: string) =>
  (await lint(file, code)).filter(([ruleId]) => ruleId === rule);

describe('nextjs entry point', () => {
  it('includes react (D3)', async () => {
    expect(await lint(PAGE, 'export default function Page() {\n  return <ul>{[1].map((n) => <li>{n}</li>)}</ul>;\n}\n')).toContainEqual([
      'react/jsx-key',
      2,
    ]);
  });

  it('applies @next/eslint-plugin-next core-web-vitals (NEXT-2)', async () => {
    expect(await lint(PAGE, 'export default function Page() {\n  return <script src="https://x.test/a.js" />;\n}\n')).toContainEqual([
      '@next/next/no-sync-scripts',
      2,
    ]);
  });

  it('re-exports the react ddd, with drivingLayer presentation (DDD-22)', () => {
    const settings = ddd({ root: ROOT }).find((config) => config.settings?.['jsisques'])?.settings;
    expect(settings?.['jsisques']).toEqual({ drivingLayer: 'presentation' });
  });

  it('allows src/app in the folder structure', async () => {
    expect(await ruleMessages(PAGE, 'export default function Page() {\n  return null;\n}\n', STRUCTURE)).toEqual([]);
  });

  describe('NEXT-1: src/app only imports presentation screens and layouts', () => {
    it.each([
      ['a screen', "import { value } from '../../contexts/plants/presentation/screens/plant-list/plant-list.screen';"],
      ['a shared layout', "import { value } from '../../shared/presentation/layouts/root/root.layout';"],
      // The plugin checks that packages exist in node_modules; `next` is not installed here.
      ['an installed package', "import { value } from 'typescript';"],
    ])('allows a page importing %s', async (_case, statement) => {
      expect(await ruleMessages(PAGE, `${statement}\nexport const copy = value;\n`, MODULES)).toEqual([]);
    });

    it('allows the root layout importing its global styles', async () => {
      expect(await ruleMessages(ROOT_LAYOUT, "import './globals.css';\nexport const copy = 1;\n", MODULES)).toEqual([]);
    });

    it.each([
      ['a component', "import { value } from '../../contexts/plants/presentation/components/plant-card/plant-card.component';"],
      ['a provider', "import { value } from '../../contexts/plants/presentation/providers/session/session.provider';"],
      ['application', "import { value } from '../../contexts/plants/application/queries/plant-find-all/plant-find-all.query';"],
    ])('errors when a page imports %s', async (_case, statement) => {
      expect(await ruleMessages(PAGE, `${statement}\nexport const copy = value;\n`, MODULES)).toEqual([[MODULES, 2]]);
    });
  });
});
