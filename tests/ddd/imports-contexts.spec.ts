import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/imports/contexts/', import.meta.url));
const MODULES = 'project-structure/independent-modules';
const TYPE_ONLY = '@typescript-eslint/no-restricted-imports';

const ADAPTER = 'src/contexts/plants/infrastructure/contexts/qr/plant-qr/plant-qr.adapter.ts';
const HANDLER = 'src/contexts/plants/application/commands/plant-create/plant-create.handler.ts';

/** Relative specifier from the adapter folder to `src/contexts/...`. */
const fromAdapter = (target: string) => `../../../../../${target}`;

async function lint(file: string, code: string, severity: 'error' | 'warn' = 'error') {
  const messages = await lintText(ddd({ drivingLayer: 'transport', root: ROOT, severity }), code, file, ROOT);
  return messages.filter((message) => message.ruleId === MODULES || message.ruleId === TYPE_ONLY);
}

describe('imports between contexts (DDD-25)', () => {
  it.each([
    ['a command through a relative path', `import { Value } from '${fromAdapter('qr/application/commands/qr-create/qr-create.command')}';`],
    ['a query through a path alias', "import { Value } from '@/contexts/qr/application/queries/qr-find-by-id/qr-find-by-id.query';"],
    ['a view model as a type (relative)', `import type { Value } from '${fromAdapter('qr/domain/view-models/qr/qr.view-model')}';`],
    ['a view model as a type (alias)', "import type { Value } from '@/contexts/qr/domain/view-models/qr/qr.view-model';"],
    ['its own domain through a path alias', "import { Value } from '@/contexts/plants/domain/aggregates/plant/plant.aggregate';"],
  ])('lets the adapter import %s', async (_case, statement) => {
    expect(await lint(ADAPTER, `${statement}\nexport type Copy = Value;\n`)).toEqual([]);
  });

  it.each([
    ['a view model as a value (relative)', `import { Value } from '${fromAdapter('qr/domain/view-models/qr/qr.view-model')}';`, TYPE_ONLY],
    ['a view model as a value (alias)', "import { Value } from '@/contexts/qr/domain/view-models/qr/qr.view-model';", TYPE_ONLY],
    ['a handler of the target', `import { Value } from '${fromAdapter('qr/application/commands/qr-create/qr-create.handler')}';`, MODULES],
    ['an aggregate of the target (alias)', "import { Value } from '@/contexts/qr/domain/aggregates/qr/qr.aggregate';", MODULES],
  ])('errors when the adapter imports %s', async (_case, statement, ruleId) => {
    const messages = await lint(ADAPTER, `${statement}\nexport type Copy = Value;\n`);
    expect(messages.map((message) => message.ruleId)).toEqual([ruleId]);
    expect(messages[0]?.severity).toBe(2);
  });

  it('errors when a file outside infrastructure/contexts imports another context', async () => {
    const code = "import { Value } from '@/contexts/qr/application/commands/qr-create/qr-create.command';\nexport type Copy = Value;\n";
    expect((await lint(HANDLER, code)).map((message) => message.ruleId)).toEqual([MODULES]);
  });

  it('downgrades type-only and module rules to warn with severity warn', async () => {
    const statement = `import { Value } from '${fromAdapter('qr/domain/view-models/qr/qr.view-model')}';`;
    const messages = await lint(ADAPTER, `${statement}\nexport type Copy = Value;\n`, 'warn');
    expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([[TYPE_ONLY, 1]]);
  });
});
