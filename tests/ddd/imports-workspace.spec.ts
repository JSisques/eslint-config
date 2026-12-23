import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

// This repository plays the workspace root: the plugin takes it as its own project root.
const APP = fileURLToPath(new URL('../fixtures/ddd/imports/workspace/apps/api/', import.meta.url));
const APP_MODULES = join(APP, 'node_modules');
const RULE = 'project-structure/independent-modules';

const LOGGER = 'src/core/logging/logger.ts';
const PLANT = 'src/contexts/plants/domain/aggregates/plant/plant.aggregate.ts';

async function lintImport(filePath: string, specifier: string, root = APP) {
  const code = `import { value } from '${specifier}';\nexport const copy = value;\n`;
  const messages = await lintText(ddd({ drivingLayer: 'transport', root }), code, filePath, APP);
  return messages.filter((message) => message.ruleId === RULE);
}

describe('packages in a pnpm workspace app (#50)', () => {
  // Created here because `node_modules/` is git-ignored.
  beforeAll(() => {
    for (const name of ['@workspace-app/only', 'workspace-app-only']) {
      mkdirSync(join(APP_MODULES, name), { recursive: true });
      writeFileSync(join(APP_MODULES, name, 'package.json'), JSON.stringify({ name }));
    }
  });

  afterAll(() => rmSync(APP_MODULES, { recursive: true, force: true }));

  it.each(['@workspace-app/only', 'workspace-app-only'])('resolves %s, installed only in the app', async (name) => {
    expect(await lintImport(LOGGER, name)).toEqual([]);
  });

  it('resolves an app package when root is relative to the working directory', async () => {
    expect(await lintImport(LOGGER, 'workspace-app-only', relative(process.cwd(), APP))).toEqual([]);
  });

  it('resolves a package installed only at the workspace root', async () => {
    expect(await lintImport(LOGGER, 'vitest')).toEqual([]);
  });

  it('still reports a package installed nowhere', async () => {
    const messages = await lintImport(LOGGER, 'not-installed-anywhere');
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toMatch(/Cannot find module/);
  });

  it.each([
    ['another layer', '../../../../../core/logging/logger', /DDD-14/],
    ['another context', '../../../../qr/domain/aggregates/qr/qr.aggregate', /DDD-14/],
  ])('still reports a forbidden import of %s', async (_case, specifier, rule) => {
    const messages = await lintImport(PLANT, specifier);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toMatch(rule);
  });
});
