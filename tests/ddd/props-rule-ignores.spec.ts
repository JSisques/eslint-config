import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { resolveOptions } from '../../src/ddd/options.js';

const ENTRIES = ['@jsisques/ddd/props-constructors', '@jsisques/ddd/value-object-constructors'];
const GLOB = 'src/domain/**/base/**';

const ignoresOf = (config: ReturnType<typeof ddd>, name: string) => {
  const entry = config.find((item) => item.name === name);
  if (!entry) throw new Error(`missing config entry ${name}`);
  return entry.ignores;
};

describe('propsRuleIgnores resolution (issue #31)', () => {
  it('defaults to an empty array', () => {
    expect(resolveOptions({ drivingLayer: 'transport' }).propsRuleIgnores).toEqual([]);
  });

  it('normalizes a single string to a one-element array', () => {
    expect(resolveOptions({ drivingLayer: 'transport', propsRuleIgnores: GLOB }).propsRuleIgnores).toEqual([GLOB]);
  });

  it('passes an array through unchanged', () => {
    const globs = [GLOB, 'src/domain/**/metadata-envelope/**'];
    expect(resolveOptions({ drivingLayer: 'transport', propsRuleIgnores: globs }).propsRuleIgnores).toEqual(globs);
  });

  it.each([
    ['an empty string', ''],
    ['an empty array', []],
    ['an empty string inside the array', [GLOB, '']],
    ['a non-string inside the array', [GLOB, 42]],
    ['a non-string value', 42],
  ])('throws a prefixed error for %s', (_label, value) => {
    expect(() => resolveOptions({ drivingLayer: 'transport', propsRuleIgnores: value } as never)).toThrow(
      /@jsisques\/eslint-config\/ddd: propsRuleIgnores must be a non-empty string or a non-empty array of non-empty strings/,
    );
  });
});

describe.each(ENTRIES)('propsRuleIgnores config composition in %s (issue #31)', (name) => {
  it('merges the globs into the ignores of the DDD-8 entries only', () => {
    const config = ddd({ drivingLayer: 'transport', propsRuleIgnores: [GLOB] });
    expect(ignoresOf(config, name)).toEqual(['**/*.spec.ts', GLOB]);
    expect(config.filter((entry) => !ENTRIES.includes(entry.name ?? '') && entry.ignores?.includes(GLOB))).toEqual([]);
  });

  it('accepts a single string like an array', () => {
    const config = ddd({ drivingLayer: 'transport', propsRuleIgnores: GLOB });
    expect(ignoresOf(config, name)).toEqual(['**/*.spec.ts', GLOB]);
  });

  it('keeps the default ignores when the option is absent', () => {
    expect(ignoresOf(ddd({ drivingLayer: 'transport' }), name)).toEqual(['**/*.spec.ts']);
  });
});