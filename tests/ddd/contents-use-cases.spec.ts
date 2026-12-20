import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const RULE = 'project-structure/file-composition';
const COMMAND = 'src/contexts/plants/application/commands/plant-create/plant-create';
const QUERY = 'src/contexts/plants/application/queries/plant-find-by-id/plant-find-by-id';

const lint = async (file: string, code: string) =>
  (await lintText(ddd({ drivingLayer: 'transport', root: ROOT }), code, file, ROOT)).filter(
    (message) => message.ruleId === RULE,
  );

const DATA_CLASS = (name: string) => `import type { IInput } from './input';
export class ${name} {
  readonly name: string;
  constructor(props: IInput) {
    this.name = props.name;
  }
}
`;

describe('command, query, input, result and handler shapes (DDD-6, DDD-17)', () => {
  it.each([
    [`${COMMAND}.command.ts`, DATA_CLASS('PlantCreateCommand')],
    [`${QUERY}.query.ts`, DATA_CLASS('PlantFindByIdQuery')],
    [`${COMMAND}.input.ts`, 'export interface IPlantCreateInput {\n  name: string;\n}\n'],
    [`${COMMAND}.result.ts`, 'export interface IPlantCreateResult {\n  id: string;\n}\n'],
    [`${QUERY}.input.ts`, 'export interface IPlantFindByIdInput {\n  id: string;\n}\n'],
    [
      `${COMMAND}.handler.ts`,
      'export class PlantCreateHandler {\n  constructor(private readonly repository: unknown) {}\n  async execute(command: unknown): Promise<void> {\n    void command;\n  }\n}\n',
    ],
  ])('accepts %s', async (file, code) => {
    expect(await lint(file, code)).toEqual([]);
  });

  it.each([
    ['a command with a method', `${COMMAND}.command.ts`, 'export class PlantCreateCommand {\n  rename(): void {}\n}\n'],
    ['a command not named after the file', `${COMMAND}.command.ts`, DATA_CLASS('CreatePlantCommand')],
    ['a second class in a command file', `${COMMAND}.command.ts`, `${DATA_CLASS('PlantCreateCommand')}export class Other {}\n`],
    ['the input interface inside the command file', `${COMMAND}.command.ts`, `${DATA_CLASS('PlantCreateCommand')}export interface IPlantCreateInput { name: string }\n`],
    ['a query with a method', `${QUERY}.query.ts`, 'export class PlantFindByIdQuery {\n  run(): void {}\n}\n'],
    ['an input without the I prefix', `${COMMAND}.input.ts`, 'export interface PlantCreateInput {\n  name: string;\n}\n'],
    ['an input file with a class', `${COMMAND}.input.ts`, 'export class IPlantCreateInput {}\n'],
    ['a result with an extra export', `${COMMAND}.result.ts`, "export interface IPlantCreateResult { id: string }\nexport const RESULT = 'x';\n"],
    ['a handler not named after the file', `${COMMAND}.handler.ts`, 'export class CreatePlantHandler {\n  execute(): void {}\n}\n'],
  ])('errors on %s', async (_case, file, code) => {
    const messages = await lint(file, code);
    expect(messages.length).toBeGreaterThan(0);
    expect(messages.every((message) => message.severity === 2)).toBe(true);
  });
});
