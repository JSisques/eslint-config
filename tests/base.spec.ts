import { describe, expect, it } from 'vitest';

import base from '../src/index.js';
import { lintText, ruleIds } from './helpers/lint.js';

const lint = (code: string) => lintText(base(), code, 'src/file.ts');

describe('base entry point', () => {
  describe('DDD-13: interface names start with I', () => {
    it('accepts an interface prefixed with I', async () => {
      expect(await lint('export interface IPlant { name: string }\n')).toEqual([]);
    });

    it('errors on an interface without the I prefix', async () => {
      const messages = await lint('export interface Plant { name: string }\n');
      expect(ruleIds(messages)).toEqual(['@typescript-eslint/naming-convention']);
      expect(messages[0]?.severity).toBe(2);
    });

    it('errors when the prefix is not followed by PascalCase (Item)', async () => {
      expect(ruleIds(await lint('export interface Item { id: string }\n'))).toEqual([
        '@typescript-eslint/naming-convention',
      ]);
    });
  });

  describe('DDD-13: object-shaped type aliases are forbidden', () => {
    it('errors on an object type alias', async () => {
      const messages = await lint('export type IPlant = { name: string };\n');
      expect(ruleIds(messages)).toEqual(['@typescript-eslint/consistent-type-definitions']);
      expect(messages[0]?.severity).toBe(2);
    });

    it.each([
      "export type Status = 'active' | 'archived';\n",
      'export interface IA { a: string }\nexport interface IB { b: string }\nexport type PlantEvent = IA | IB;\n',
      'export interface IPlant { name: string }\nexport type ReadonlyPlant = Readonly<IPlant>;\n',
    ])('allows non-object aliases without prefix: %s', async (code) => {
      expect(await lint(code)).toEqual([]);
    });
  });

  describe('typescript-eslint recommended preset', () => {
    it('reports explicit any with the upstream severity', async () => {
      const messages = await lint('export const value: any = 1;\n');
      expect(ruleIds(messages)).toEqual(['@typescript-eslint/no-explicit-any']);
      expect(messages[0]?.severity).toBe(2);
    });
  });

  describe('severity option', () => {
    const lintWith = (severity: 'error' | 'warn', code: string) =>
      lintText(base({ severity }), code, 'src/file.ts');

    it('reports our own rules as errors by default', async () => {
      expect((await lint('export interface Plant { name: string }\n'))[0]?.severity).toBe(2);
      expect((await lint('export type IPlant = { name: string };\n'))[0]?.severity).toBe(2);
    });

    it('downgrades our own rules to warnings with severity warn', async () => {
      expect((await lintWith('warn', 'export interface Plant { name: string }\n'))[0]?.severity).toBe(1);
      expect((await lintWith('warn', 'export type IPlant = { name: string };\n'))[0]?.severity).toBe(1);
    });

    it('leaves upstream preset severities untouched with severity warn', async () => {
      expect(
        (await lintWith('warn', 'export const value: any = 1;\n')).map((message) => [message.ruleId, message.severity]),
      ).toEqual([['@typescript-eslint/no-explicit-any', 2]]);
    });

    it('throws on a severity outside error and warn', () => {
      expect(() => base({ severity: 'critical' as never })).toThrow(/severity/);
    });
  });
});
