import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { resolveOptions } from '../../src/ddd/options.js';
import { folderStructure } from '../../src/ddd/structure/index.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/skeleton/valid/', import.meta.url));
const GOLDEN = fileURLToPath(new URL('../fixtures/ddd/application/folder-structure.golden.json', import.meta.url));

interface IGolden {
  projectRoot: string;
  structureRoot: string;
  longPathsInfo: boolean;
  structure: { name: string; children?: { name: string }[] }[];
}

const golden: IGolden = JSON.parse(readFileSync(GOLDEN, 'utf8'));

/** The golden records `<ROOT>` for the machine-specific fixture path. */
const normalize = (config: { projectRoot?: string }): IGolden => ({
  ...config,
  projectRoot: '<ROOT>',
}) as IGolden;

describe('application layout folder-structure (regression guard, issue #30)', () => {
  it('is deep-equal to the golden captured before the library kit redefinition', () => {
    const config = folderStructure(resolveOptions({ drivingLayer: 'transport', root: ROOT }));
    expect(normalize(config)).toEqual(golden);
  });

  it('keeps every context of the fixture in the golden tree', () => {
    const contextNames = golden.structure
      .find((rule) => rule.name === 'contexts')
      ?.children?.filter((child) => child.name !== '{kebab-case}(.{kebab-case})?.(ts|tsx|mts|cts)')
      .map((child) => child.name);
    expect(contextNames).toEqual(['plants']);
  });

  it('adds only the free routing folder for framework layouts (NEXT-1, ASTRO-5)', () => {
    const config = folderStructure(resolveOptions({ drivingLayer: 'transport', root: ROOT, routes: 'app' }));
    expect(normalize(config)).toEqual({
      ...golden,
      structure: [...golden.structure, { name: 'app', children: [] }],
    });
  });
});