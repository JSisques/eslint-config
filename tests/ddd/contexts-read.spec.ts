import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { readContexts } from '../../src/ddd/contexts.js';
import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/ddd/contexts-read/', import.meta.url));
const RULE = 'project-structure/folder-structure';

describe('readContexts', () => {
  it('keeps kebab-case folders only, ignoring files and other names', () => {
    expect(readContexts(`${FIXTURES}mixed`)).toEqual(['plants']);
  });

  it('returns no contexts when src/contexts does not exist', () => {
    expect(readContexts(`${FIXTURES}empty`)).toEqual([]);
  });

  it('rethrows read errors other than a missing folder', () => {
    expect(() => readContexts('\u0000invalid')).toThrow();
  });
});

describe('ddd root option', () => {
  afterEach(() => vi.restoreAllMocks());

  it('defaults root to process.cwd()', () => {
    vi.spyOn(process, 'cwd').mockReturnValue(`${FIXTURES}mixed`);
    const [config] = ddd({ drivingLayer: 'transport' });
    const [, options] = config?.rules?.['project-structure/folder-structure'] as [string, { projectRoot: string }];
    expect(options.projectRoot).toBe(`${FIXTURES}mixed`);
  });
});

describe('composition roots accept every linted TypeScript extension', () => {
  it.each(['src/main.mts', 'src/contexts/plants/plants.module.cts'])('accepts %s', async (file) => {
    const root = `${FIXTURES}roots`;
    const messages = await lintText(ddd({ drivingLayer: 'transport', root }), 'export {};\n', file, root);
    expect(messages.filter((message) => message.ruleId === RULE)).toEqual([]);
  });
});
