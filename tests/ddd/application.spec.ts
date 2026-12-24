import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const FIXTURES = fileURLToPath(new URL('../fixtures/ddd/application/', import.meta.url));
const VALID = `${FIXTURES}valid`;
const INVALID = `${FIXTURES}invalid`;
const APPLICATION = 'src/contexts/plants/application';
const RULE = 'project-structure/folder-structure';

const lintIn = async (root: string, file: string) =>
  (await lintText(ddd({ drivingLayer: 'transport', root }), 'export {};\n', `${APPLICATION}/${file}`, root)).filter(
    (message) => message.ruleId === RULE,
  );

describe('application kinds (DDD-3, DDD-4, DDD-5, DDD-6, DDD-6b, DDD-9, DDD-19)', () => {
  it.each([
    'commands/plant-create/plant-create.command.ts',
    'commands/plant-create/plant-create.input.ts',
    'commands/plant-create/plant-create.handler.ts',
    'commands/plant-create/plant-create.result.ts',
    'commands/plant-create/plant-create.handler.spec.ts',
    'queries/plant-find-by-id/plant-find-by-id.query.ts',
    'queries/plant-find-by-id/plant-find-by-id.input.ts',
    'queries/plant-find-by-id/plant-find-by-id.handler.ts',
    'queries/plant-find-by-id/plant-find-by-id.handler.spec.ts',
    'ports/plant-notifier/plant-notifier.port.ts',
    'constants/max-name-length/max-name-length.constants.ts',
    'integration-events/note-created/note-created.integration-event.ts',
    'integration-events/note-created-v2/note-created-v2.integration-event.ts',
    'services/write/assert-plant-exists/assert-plant-exists.service.ts',
    'services/write/assert-plant-exists/assert-plant-exists.service.spec.ts',
    'services/read/enrich-plant/enrich-plant.service.ts',
    'services/read/enrich-plant/enrich-plant.service.spec.ts',
  ])('accepts %s', async (file) => {
    expect(await lintIn(VALID, file)).toEqual([]);
  });

  it('accepts an integration event in src/shared (DDD-38)', async () => {
    const file = 'src/shared/application/integration-events/note-created/note-created.integration-event.ts';
    const messages = await lintText(ddd({ drivingLayer: 'transport', root: VALID }), 'export {};\n', file, VALID);
    expect(messages.filter((message) => message.ruleId === RULE)).toEqual([]);
  });

  it.each([
    ['DDD-38: another file next to an integration event', 'integration-events/plant-created/plant-created.integration-event.spec.ts'],
    ['DDD-38: another file next to a later version', 'integration-events/plant-created-v2/plant-created-v2.integration-event.spec.ts'],
    ['DDD-38: integration event without its folder', 'integration-events/plant-moved.integration-event.ts'],
    ['DDD-38: integration event not named after its folder', 'integration-events/plant-updated/plant-removed.integration-event.ts'],
    ['DDD-6: command folder without .handler.spec.ts', 'commands/plant-update/plant-update.command.ts'],
    ['DDD-5/DDD-6b: .result.ts in a query folder', 'queries/plant-find-all/plant-find-all.result.ts'],
    ['DDD-19: command name without {entity}-{action}', 'commands/create/create.command.ts'],
    ['DDD-5: read-side assert service', 'services/read/assert-plant-view-model-exists/assert-plant-view-model-exists.service.ts'],
    ['DDD-3: services group outside read/write', 'services/misc/plant-sync/plant-sync.service.ts'],
    ['DDD-3: service without the required group', 'services/plant-sync/plant-sync.service.ts'],
    ['DDD-9: service without its spec', 'services/write/plant-sync/plant-sync.service.ts'],
    ['DDD-2: unknown kind folder', 'use-cases/plant-create/plant-create.use-case.ts'],
  ])('warns on %s', async (_case, file) => {
    expect(await lintIn(INVALID, file)).toHaveLength(1);
  });
});
