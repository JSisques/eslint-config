import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const COMPOSITION = 'project-structure/file-composition';
const CONTRACT = 'jsisques/integration-event-contract';

const fileIn = (base: string, name = 'note-created') =>
  `${base}/application/integration-events/${name}/${name}.integration-event.ts`;

const lint = async (file: string, code: string, severity: 'error' | 'warn' = 'error') => {
  const layout = file.startsWith('src/application/') ? 'library' : 'application';
  return (await lintText(ddd({ layout, drivingLayer: 'transport', root: ROOT, severity }), code, file, ROOT))
    .filter((message) => message.ruleId === COMPOSITION || message.ruleId === CONTRACT)
    .map((message) => [message.ruleId, message.severity]);
};

const FIELDS = "{ name: 'note.created', version: 1, payload: z.object({}) }";
const VALUE = `export const noteCreatedContract = ${FIELDS};\n`;
const TYPE = 'export type NoteCreatedPayload = z.infer<typeof noteCreatedContract.payload>;\n';

describe.each(['src/contexts/notes', 'src/shared'])('integration event file in %s (DDD-38)', (base) => {
  it.each([
    `import { z } from 'zod';\n\n${VALUE}\n${TYPE}`,
    `export const noteCreatedContract = defineContract(${FIELDS});\n${TYPE}`,
    `export const noteCreatedContract = ${FIELDS} as const satisfies IEventContract;\n${TYPE}`,
  ])('accepts %j', async (code) => {
    expect(await lint(fileIn(base), code)).toEqual([]);
  });

  it.each([
    ['a contract with another name', `export const noteContract = ${FIELDS};\n`],
    ['a type with another name', `${VALUE}export type NotePayload = string;\n`],
    ['a second type', `${VALUE}${TYPE}export type Other = string;\n`],
    ['a second constant', `${VALUE}export const MAX = 1;\n`],
    ['a second constant made by a call', `${VALUE}export const other = z.string();\n`],
    ['a private constant', `const title = z.string();\n${VALUE}`],
    ['a function', `${VALUE}export function parse(): void {}\n`],
    ['a private function', `${VALUE}function parse(): void {}\n`],
    ['an interface', `${VALUE}export interface INote {}\n`],
    ['a class', `${VALUE}export class Note {}\n`],
  ])('errors on %s', async (_case, code) => {
    const messages = await lint(fileIn(base), code);
    expect(messages).toContainEqual([COMPOSITION, 2]);
    expect(await lint(fileIn(base), code, 'warn')).toEqual(messages.map(([rule]) => [rule, 1]));
  });

  it('checks the contract with the configured severity', async () => {
    const code = `export const noteCreatedV2Contract = ${FIELDS};\n`;
    expect(await lint(fileIn(base, 'note-created-v2'), code)).toEqual([[CONTRACT, 2]]);
    expect(await lint(fileIn(base, 'note-created-v2'), code, 'warn')).toEqual([[CONTRACT, 1]]);
  });
});

describe('integration events outside the contexts and the shared kernel', () => {
  it('leaves a library as it was: only DDD-15 applies', async () => {
    expect(await lint(fileIn('src'), 'export const anyName = z.object({});\nexport class Other {}\n')).toEqual([]);
    expect(await lint(fileIn('src'), VALUE)).toEqual([[COMPOSITION, 2]]);
  });
});
