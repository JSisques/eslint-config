import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/ddd/skeleton/', import.meta.url));
const VALID = `${FIXTURES}valid`;
const INVALID = `${FIXTURES}invalid`;
const RULE = 'project-structure/folder-structure';

const lintIn = async (
  root: string,
  filePath: string,
  severity: 'error' | 'warn' = 'error',
) =>
  (await lintText(ddd({ drivingLayer: 'transport', root, severity }), 'export {};\n', filePath, root)).filter(
    (message) => message.ruleId === RULE,
  );

describe('ddd factory contract (DDD-22)', () => {
  it('throws when drivingLayer is missing', () => {
    expect(() => ddd({} as never)).toThrow(/drivingLayer/);
  });

  it('throws when drivingLayer is not transport or presentation', () => {
    expect(() => ddd({ drivingLayer: 'ui' } as never)).toThrow(/drivingLayer/);
  });

  it('throws when severity is not error or warn', () => {
    expect(() => ddd({ drivingLayer: 'transport', severity: 'critical' } as never)).toThrow(/severity/);
  });

  it('exposes drivingLayer in settings.jsisques for custom rules', () => {
    const settings = ddd({ layout: 'library', drivingLayer: 'presentation', root: VALID }).find((config) => config.settings)?.settings;
    expect(settings?.['jsisques']).toEqual({ drivingLayer: 'presentation' });
  });

  it('ships folder-structure as error by default', async () => {
    const [message] = await lintIn(INVALID, 'src/utils/helper.ts');
    expect(message?.severity).toBe(2);
  });

  it('downgrades folder-structure to warn with severity warn', async () => {
    const [message] = await lintIn(INVALID, 'src/utils/helper.ts', 'warn');
    expect(message?.severity).toBe(1);
  });
});

describe('src top level (DDD-23, DDD-24)', () => {
  it.each([
    'src/main.ts',
    'src/app.module.ts',
    'src/contexts/contexts.module.ts',
    'src/contexts/plants/plants.module.ts',
    'src/contexts/plants/domain/enums/plant-status/plant-status.enum.ts',
    'src/contexts/plants/application/ports/plant-notifier/plant-notifier.port.ts',
    'src/contexts/plants/infrastructure/constants/page-size/page-size.constants.ts',
    'src/contexts/plants/transport/shared/constants/cookie-name/cookie-name.constants.ts',
    'src/shared/domain/enums/locale/locale.enum.ts',
    'src/core/x.ts',
  ])('accepts %s', async (filePath) => {
    expect(await lintIn(VALID, filePath)).toEqual([]);
  });

  it('rejects folders outside contexts, shared and core', async () => {
    expect(await lintIn(INVALID, 'src/utils/helper.ts')).toHaveLength(1);
  });

  it('rejects a context folder that is not kebab-case', async () => {
    expect(await lintIn(INVALID, 'src/contexts/Plants/plants.module.ts')).toHaveLength(1);
  });

  it('rejects an unknown layer folder', async () => {
    expect(await lintIn(INVALID, 'src/contexts/plants/misc/x.ts')).toHaveLength(1);
  });
});

describe('driving layer folder follows drivingLayer (DDD-22)', () => {
  it('rejects presentation/ when drivingLayer is transport', async () => {
    expect(await lintIn(INVALID, 'src/contexts/plants/presentation/x.ts')).toHaveLength(1);
  });
});

describe('presentation only in a library (S3)', () => {
  it.each([
    ['alone', { drivingLayer: 'presentation' }],
    ['in an array', { drivingLayer: ['transport', 'presentation'] }],
    ['with the application layout', { drivingLayer: 'presentation', layout: 'application' }],
    ['with the api option', { drivingLayer: 'presentation', api: ['rest'] }],
  ])('throws %s, naming contexts()', (_case, options) => {
    expect(() => ddd(options as never)).toThrow(/presentation only works with layout library.*contexts\(\)/);
  });
});
