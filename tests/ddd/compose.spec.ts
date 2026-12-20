import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import base from '../../src/index.js';
import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/imports/contexts/', import.meta.url));
const ADAPTER = 'src/contexts/plants/infrastructure/contexts/qr/plant-qr/plant-qr.adapter.ts';

describe('composing base and ddd', () => {
  it('lints with both configs without plugin redefinition errors', async () => {
    const config = [...base(), ...ddd({ drivingLayer: 'transport', root: ROOT })];
    const messages = await lintText(config, 'export interface Plant { id: string }\n', ADAPTER, ROOT);
    expect(messages.map((message) => message.ruleId)).toContain('@typescript-eslint/naming-convention');
    expect(messages.filter((message) => message.ruleId === null)).toEqual([]);
  });
});
