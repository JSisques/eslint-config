import { describe, expect, it } from 'vitest';

import base from '../src/index.js';
import { lintText, ruleIds } from './helpers/lint.js';

const lint = (code: string) => lintText(base, code, 'src/file.ts');

describe('base entry point', () => {
  describe('DDD-13: interface names start with I', () => {
    it('accepts an interface prefixed with I', async () => {
      expect(await lint('export interface IPlant { name: string }\n')).toEqual([]);
    });

    it('warns on an interface without the I prefix', async () => {
      const messages = await lint('export interface Plant { name: string }\n');
      expect(ruleIds(messages)).toEqual(['@typescript-eslint/naming-convention']);
      expect(messages[0]?.severity).toBe(1);
    });

    it('warns when the prefix is not followed by PascalCase (Item)', async () => {
      expect(ruleIds(await lint('export interface Item { id: string }\n'))).toEqual([
        '@typescript-eslint/naming-convention',
      ]);
    });
  });

  describe('DDD-13: object-shaped type aliases are forbidden', () => {
    it('warns on an object type alias', async () => {
      const messages = await lint('export type IPlant = { name: string };\n');
      expect(ruleIds(messages)).toEqual(['@typescript-eslint/consistent-type-definitions']);
      expect(messages[0]?.severity).toBe(1);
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
});
