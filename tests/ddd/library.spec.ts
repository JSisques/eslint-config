import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd, type IDddOptions } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/library/', import.meta.url));
const KIT = fileURLToPath(new URL('../fixtures/ddd/library-kit/', import.meta.url));
const SKELETON = fileURLToPath(new URL('../fixtures/ddd/skeleton/valid/', import.meta.url));
const STRUCTURE = 'project-structure/folder-structure';
const IMPORTS = 'project-structure/independent-modules';

const BOTH: IDddOptions = { layout: 'library', drivingLayer: ['transport', 'presentation'], root: ROOT };

const lint = async (options: IDddOptions, filePath: string, code = 'export {};\n') =>
  lintText(ddd(options), code, filePath, options.root);

const only = async (ruleId: string, options: IDddOptions, filePath: string, code?: string) =>
  (await lint(options, filePath, code)).filter((message) => message.ruleId === ruleId);

describe('ddd options contract', () => {
  it.each([
    ['an empty drivingLayer array', { drivingLayer: [] }],
    ['a repeated driving layer', { drivingLayer: ['transport', 'transport'] }],
    ['an unknown driving layer in the array', { drivingLayer: ['transport', 'ui'] }],
  ])('throws on %s', (_case, options) => {
    expect(() => ddd(options as never)).toThrow(/drivingLayer/);
  });

  it('throws on an unknown layout', () => {
    expect(() => ddd({ drivingLayer: 'transport', layout: 'monorepo' } as never)).toThrow(/layout/);
  });

  it('exposes every driving layer in settings.jsisques', () => {
    const settings = ddd(BOTH).find((config) => config.settings)?.settings;
    expect(settings?.['jsisques']).toEqual({ drivingLayer: ['transport', 'presentation'] });
  });
});

describe('library layout structure', () => {
  it.each([
    'src/index.ts',
    'src/domain/enums/locale/locale.enum.ts',
    'src/application/ports/clock/clock.port.ts',
    'src/infrastructure/constants/page-size/page-size.constants.ts',
    'src/infrastructure/persistence/typeorm/entities/plant/plant.entity.ts',
    'src/infrastructure/persistence/indexed-db/entities/plant/plant.entity.ts',
    'src/transport/shared/constants/cookie-name/cookie-name.constants.ts',
    'src/presentation/hooks/use-clock/use-clock.hook.ts',
  ])('accepts %s with both driving layers', async (filePath) => {
    expect(await only(STRUCTURE, BOTH, filePath)).toEqual([]);
  });

  it.each(['src/contexts/plants/plants.module.ts', 'src/shared/domain/x.ts', 'src/core/x.ts', 'src/utils/x.ts'])(
    'rejects %s',
    async (filePath) => {
      expect(await only(STRUCTURE, BOTH, filePath)).toHaveLength(1);
    },
  );

  it('rejects a driving layer that is not configured', async () => {
    const options: IDddOptions = { layout: 'library', drivingLayer: 'transport', root: ROOT };
    expect(await only(STRUCTURE, options, 'src/presentation/hooks/use-clock/use-clock.hook.ts')).toHaveLength(1);
  });

  it('keeps the application layout as the default', async () => {
    const options: IDddOptions = { drivingLayer: 'transport', root: ROOT };
    expect(await only(STRUCTURE, options, 'src/domain/enums/locale/locale.enum.ts')).toHaveLength(1);
  });

  it('accepts both driving layers inside a context in the application layout', async () => {
    const options: IDddOptions = { drivingLayer: ['transport', 'presentation'], root: SKELETON };
    expect(await only(STRUCTURE, options, 'src/contexts/plants/transport/shared/constants/cookie-name/cookie-name.constants.ts')).toEqual([]);
  });
});

describe('library layout kit mode (issue #30)', () => {
  const KIT_OPTIONS: IDddOptions = { layout: 'library', drivingLayer: ['transport', 'presentation'], root: KIT };

  it.each([
    'src/domain/aggregate-root.ts',
    'src/domain/entity.ts',
    'src/domain/querying/in-memory-query.ts',
    'src/infrastructure/persistence/event-sourced-repository.ts',
    'src/infrastructure/messaging/in-memory-outbox.ts',
    'src/transport/errors/http-exception.ts',
    'src/presentation/state/app-state.ts',
  ])('accepts kit-shaped %s with free interior', async (filePath) => {
    expect(await only(STRUCTURE, KIT_OPTIONS, filePath)).toEqual([]);
  });

  it.each(['src/kinds/entity.ts', 'src/misc/helper.ts', 'src/contexts/plants/x.ts', 'src/shared/x.ts', 'src/core/x.ts', 'src/utils/x.ts'])(
    'rejects %s outside the layer skeleton',
    async (filePath) => {
      expect(await only(STRUCTURE, KIT_OPTIONS, filePath)).toHaveLength(1);
    },
  );

  it('rejects a driving layer that is not configured in kit mode', async () => {
    const options: IDddOptions = { layout: 'library', drivingLayer: 'transport', root: KIT };
    expect(await only(STRUCTURE, options, 'src/presentation/state/app-state.ts')).toHaveLength(1);
  });
});

describe('library layout imports (DDD-14)', () => {
  const FILES = {
    domain: 'src/domain/enums/locale/locale.enum.ts',
    application: 'src/application/ports/clock/clock.port.ts',
    query: 'src/application/queries/plant-find-all/plant-find-all.query.ts',
    infrastructure: 'src/infrastructure/constants/page-size/page-size.constants.ts',
    transport: 'src/transport/shared/constants/cookie-name/cookie-name.constants.ts',
    hook: 'src/presentation/hooks/use-clock/use-clock.hook.ts',
  };
  type File = keyof typeof FILES;

  async function lintImport(from: File, to: File) {
    const depth = FILES[from].split('/').length - 1;
    const specifier = `${'../'.repeat(depth)}${FILES[to].replace(/\.ts$/, '')}`;
    return only(IMPORTS, BOTH, FILES[from], `import { value } from '${specifier}';\nexport const copy = value;\n`);
  }

  it.each<[File, File]>([
    ['application', 'domain'],
    ['infrastructure', 'application'],
    ['transport', 'application'],
    ['transport', 'domain'],
    ['hook', 'query'],
    ['hook', 'domain'],
  ])('allows %s importing %s', async (from, to) => {
    expect(await lintImport(from, to)).toEqual([]);
  });

  it.each<[File, File]>([
    ['domain', 'application'],
    ['application', 'infrastructure'],
    ['transport', 'hook'],
    ['hook', 'transport'],
    ['infrastructure', 'transport'],
  ])('warns when %s imports %s', async (from, to) => {
    expect(await lintImport(from, to)).toHaveLength(1);
  });
});

describe('library layout content rules', () => {
  it.each([
    ['src/domain/events/locale-changed/locale-changed.event.ts', 'jsisques/props-constructor'],
    ['src/domain/value-objects/locale/locale.vo.ts', 'jsisques/value-object-constructor'],
  ])('DDD-8 checks constructors in %s', async (file, rule) => {
    const messages = await lint(
      BOTH,
      file,
      'export class Thing {\n  constructor(a: string, b: string) {}\n}\n',
    );
    expect(messages.map((message) => message.ruleId)).toContain(rule);
  });

  it('DDD-11 keeps the clock out of src/domain', async () => {
    const messages = await lint(BOTH, 'src/domain/enums/locale/locale.enum.ts', 'export const at = Date.now();\n');
    expect(messages.map((message) => message.ruleId)).toContain('no-restricted-syntax');
  });

  it('DDD-17 checks command data classes in src/application', async () => {
    const messages = await lint(
      BOTH,
      'src/application/commands/plant-create/plant-create.command.ts',
      'export class Wrong {\n  run() {}\n}\n',
    );
    expect(messages.map((message) => message.ruleId)).toContain('project-structure/file-composition');
  });
});
