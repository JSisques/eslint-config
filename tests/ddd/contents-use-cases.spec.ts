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

  const HANDLERS = [
    [`${COMMAND}.handler.ts`, 'PlantCreateHandler'],
    [`${QUERY}.handler.ts`, 'PlantFindByIdHandler'],
  ] as const;

  it.each(HANDLERS)('accepts local variables in %s', async (file, name) => {
    const code = `export class ${name} {
  async execute(input: { a: string }): Promise<void> {
    const text = 'a';
    const member = input.a;
    let count = 1;
    const made = this.make();
    const awaited = await this.run();
    const { a } = input;
    const [first] = input.a;
    const converted = String(1);
    const date = new Date(0);
    const callback = () => 1;
    const _unused = 1;
    const MAX_ITEMS = 10;
    const $ref2 = String(2);
  }
}
`;
    expect(await lint(file, code)).toEqual([]);
  });

  it.each(
    HANDLERS.flatMap(([file, name]) =>
      [
        'export class Other {}',
        'class Other {}',
        "const LIMIT = 'x';",
        "export const LIMIT = 'x';",
        'const LIMIT = String(1);',
        'export const LIMIT = String(1);',
      ].map((extra) => [extra, file, name] as const),
    ),
  )('errors on `%s` at file level in %s', async (extra, file, name) => {
    const messages = await lint(file, `${extra}\nexport class ${name} {\n  execute(): void {}\n}\n`);
    expect(messages.length).toBeGreaterThan(0);
  });

  describe('local variables in the constructor of a command (DDD-17, DDD-35)', () => {
    const COMMAND_BASES = [
      ['a context', 'src/contexts/plants', undefined],
      ['the shared kernel', 'src/shared', undefined],
      ['a library', 'src', 'library'],
    ] as const;

    const lintCommand = async (base: string, layout: 'library' | undefined, code: string) =>
      (
        await lintText(
          ddd({ drivingLayer: 'transport', root: ROOT, ...(layout && { layout }) }),
          code,
          `${base}/application/commands/plant-create/plant-create.command.ts`,
          ROOT,
        )
      ).filter((message) => message.ruleId === RULE || message.ruleId === 'jsisques/command-value-objects');

    const command = (body: string, nameType = 'PlantNameValueObject') => `import { convertFields } from '@jsisques/ddd-kit';
import { PlantNameValueObject } from '../../../domain/value-objects/plant-name/plant-name.vo';
import type { IPlantCreateInput } from './plant-create.input';
export class PlantCreateCommand {
  readonly name: ${nameType};
  constructor(input: IPlantCreateInput) {
    ${body}
  }
}
`;
    const WITH_VARIABLE = `const fields = convertFields(input, {
      name: (name) => new PlantNameValueObject(name),
    });
    this.name = fields.name;`;
    const WITH_DESTRUCTURING = `({ name: this.name } = convertFields(input, {
      name: (name) => new PlantNameValueObject(name),
    }));`;

    it.each(COMMAND_BASES)('accepts the result of convertFields in a variable in %s', async (_case, base, layout) => {
      expect(await lintCommand(base, layout, command(WITH_VARIABLE))).toEqual([]);
    });

    it.each(COMMAND_BASES)('accepts the destructuring assignment in %s', async (_case, base, layout) => {
      expect(await lintCommand(base, layout, command(WITH_DESTRUCTURING))).toEqual([]);
    });

    it.each(COMMAND_BASES)('still requires value objects in the fields in %s', async (_case, base, layout) => {
      const messages = await lintCommand(base, layout, command(WITH_VARIABLE, 'string'));
      expect(messages.map((message) => message.ruleId)).toEqual(['jsisques/command-value-objects']);
    });

    it.each([
      "const LIMIT = 'x';",
      "export const LIMIT = 'x';",
      'const LIMIT = String(1);',
      'export const LIMIT = String(1);',
      'class Other {}',
    ])('errors on `%s` at file level in a command', async (extra) => {
      expect(await lint(`${COMMAND}.command.ts`, `${command(WITH_VARIABLE)}${extra}\n`)).not.toEqual([]);
    });

    it.each(["const text = 'a';", 'const text = String(props.name);'])('errors on `%s` in a query', async (variable) => {
      const code = DATA_CLASS('PlantFindByIdQuery').replace('this.name =', `${variable}\n    this.name =`);
      expect(await lint(`${QUERY}.query.ts`, code)).toHaveLength(1);
    });
  });

  describe('an input as an interface or a type (DDD-6, DDD-35)', () => {
    const BASES = [
      ['a context', 'src/contexts/plants', undefined],
      ['the shared kernel', 'src/shared', undefined],
      ['a library', 'src', 'library'],
    ] as const;
    const KINDS = BASES.flatMap(([name, base, layout]) =>
      (['commands', 'queries'] as const).map((kind) => [kind, name, base, layout] as const),
    );
    const IMPORT = "import type { IPlantPrimitives } from '@/domain/primitives/plant/plant.primitives';\n";
    const TYPE = "export type IPlantUpdateInput = Pick<IPlantPrimitives, 'id'>;\n";

    const lintInput = async (kind: string, base: string, layout: 'library' | undefined, code: string) =>
      (
        await lintText(
          ddd({ drivingLayer: 'transport', root: ROOT, ...(layout && { layout }) }),
          IMPORT + code,
          `${base}/application/${kind}/plant-update/plant-update.input.ts`,
          ROOT,
        )
      )
        .map((message) => message.ruleId)
        .filter((rule) => rule === RULE || rule === 'jsisques/command-input-plain-values');

    it.each(KINDS)('accepts one type or one interface in %s of %s', async (kind, _name, base, layout) => {
      for (const code of [
        TYPE,
        "export type IPlantUpdateInput = Pick<IPlantPrimitives, 'title' | 'content'>;\n",
        "export type IPlantUpdateInput = Pick<IPlantPrimitives, 'id'> & Partial<Pick<IPlantPrimitives, 'title' | 'content'>>;\n",
        'export interface IPlantUpdateInput {\n  id: string;\n}\n',
      ]) {
        expect(await lintInput(kind, base, layout, code)).toEqual([]);
      }
    });

    it.each(KINDS)('errors on anything else in %s of %s', async (kind, _name, base, layout) => {
      for (const code of [
        `${TYPE}export type IOtherInput = IPlantPrimitives;\n`,
        `${TYPE}type Other = string;\n`,
        `${TYPE}export interface IOtherInput { id: string }\n`,
        `${TYPE}export interface IPlantUpdateInput { title: string }\n`,
        TYPE.replace('IPlantUpdateInput', 'PlantUpdateInput'),
      ]) {
        expect(await lintInput(kind, base, layout, code)).toContain(RULE);
      }
    });

    it.each(BASES)('errors on a type with a value object in a command of %s', async (_name, base, layout) => {
      const code = `import type { PlantNameValueObject } from '@/domain/value-objects/plant-name/plant-name.vo';
export type IPlantUpdateInput = Pick<IPlantPrimitives, 'id'> & { name: PlantNameValueObject };
`;
      expect(await lintInput('commands', base, layout, code)).toEqual(['jsisques/command-input-plain-values']);
    });

    it('still errors on a result as a type', async () => {
      expect(await lint(`${COMMAND}.result.ts`, 'export type IPlantCreateResult = { id: string };\n')).not.toEqual([]);
    });
  });
});
