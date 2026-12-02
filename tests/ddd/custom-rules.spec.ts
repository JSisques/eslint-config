import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const QUERY_HANDLER = 'src/contexts/plants/application/queries/plant-find-by-id/plant-find-by-id.handler.ts';
const COMMAND_HANDLER = 'src/contexts/plants/application/commands/plant-create/plant-create.handler.ts';

const customMessages = async (file: string, code: string) =>
  (await lintText(ddd({ drivingLayer: 'transport', root: ROOT }), code, file, ROOT)).filter((message) =>
    message.ruleId?.startsWith('jsisques/'),
  );

describe('ddd custom rules wiring', () => {
  it('DDD-5 warns on a query handler without PaginatedResult', async () => {
    const messages = await customMessages(
      QUERY_HANDLER,
      'export class PlantFindByIdHandler {\n  async execute(): Promise<number> {\n    return 1;\n  }\n}\n',
    );
    expect(messages.map((message) => [message.ruleId, message.severity])).toEqual([
      ['jsisques/query-handler-returns-paginated-result', 1],
    ]);
  });

  it('DDD-5 ignores command handlers', async () => {
    const code = 'export class PlantCreateHandler {\n  async execute(): Promise<void> {}\n}\n';
    expect(await customMessages(COMMAND_HANDLER, code)).toEqual([]);
  });
});
