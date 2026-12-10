import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { toSourceSpecifier } from '../../src/ddd/imports/node-next.js';

describe('toSourceSpecifier', () => {
  let directory: string;
  let filename: string;

  beforeAll(() => {
    directory = mkdtempSync(join(tmpdir(), 'node-next-specifier-'));
    filename = join(directory, 'importer.ts');
    for (const file of ['a.ts', 'view.tsx', 'only-tsx.tsx', 'common.cts', 'both.ts', 'both.tsx', 'emitted.js', 'emitted.ts']) {
      writeFileSync(join(directory, file), 'export {};\n');
    }
  });

  afterAll(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it.each([
    ['.js to .ts', './a.js', './a.ts'],
    ['.js to .tsx', './only-tsx.js', './only-tsx.tsx'],
    ['.jsx to .tsx', './view.jsx', './view.tsx'],
    ['.cjs to .cts', './common.cjs', './common.cts'],
    ['.js to .ts before .tsx', './both.js', './both.ts'],
  ])('maps %s', (_case, specifier, expected) => {
    expect(toSourceSpecifier(specifier, filename)).toBe(expected);
  });

  it.each([
    ['an emitted file that exists next to its source', './emitted.js'],
    ['a specifier with no source file', './missing.js'],
    ['an extensionless specifier', './a'],
    ['a package specifier', 'some-package/index.js'],
  ])('leaves %s unchanged', (_case, specifier) => {
    expect(toSourceSpecifier(specifier, filename)).toBe(specifier);
  });
});
