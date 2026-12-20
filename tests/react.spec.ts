import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import react, { ddd } from '../src/react.js';
import { lintText } from './helpers/lint.js';

const ROOT = fileURLToPath(new URL('./fixtures/ddd/contents/', import.meta.url));
const COMPONENT = 'src/contexts/plants/presentation/components/plant-card/plant-card.component.tsx';
const HOOK = 'src/contexts/plants/presentation/hooks/use-plants/use-plants.hook.ts';

const lint = async (file: string, code: string) =>
  (await lintText(react(), code, file, ROOT)).map((message) => [message.ruleId, message.severity]);

describe('react entry point', () => {
  it('includes base (D3)', async () => {
    expect(await lint(COMPONENT, 'export interface Props { id: string }\n')).toContainEqual([
      '@typescript-eslint/naming-convention',
      2,
    ]);
  });

  it('re-exports ddd preconfigured with drivingLayer presentation (DDD-22)', () => {
    const settings = ddd({ root: ROOT }).find((config) => config.settings?.['jsisques'])?.settings;
    expect(settings?.['jsisques']).toEqual({ drivingLayer: 'presentation' });
  });

  it('does not require importing React for JSX (jsx-runtime)', async () => {
    expect(await lint(COMPONENT, 'export const Card = () => <div />;\n')).toEqual([]);
  });

  it('applies eslint-plugin-react recommended with upstream severities', async () => {
    expect(await lint(COMPONENT, 'export const List = () => <ul>{[1].map((n) => <li>{n}</li>)}</ul>;\n')).toContainEqual([
      'react/jsx-key',
      2,
    ]);
  });

  it('applies rules-of-hooks in .ts hooks', async () => {
    const code = 'import { useState } from "react";\nexport function usePlants(on: boolean) {\n  if (on) useState(0);\n}\n';
    expect(await lint(HOOK, code)).toContainEqual(['react-hooks/rules-of-hooks', 2]);
  });

  it('applies exhaustive-deps as an error by default', async () => {
    const code =
      'import { useEffect } from "react";\nexport function usePlants(id: string) {\n  useEffect(() => {\n    void id;\n  }, []);\n}\n';
    expect(await lint(HOOK, code)).toContainEqual(['react-hooks/exhaustive-deps', 2]);
  });

  it('applies jsx-a11y recommended', async () => {
    expect(await lint(COMPONENT, 'export const Photo = () => <img src="a.png" />;\n')).toContainEqual(['jsx-a11y/alt-text', 2]);
  });

  it('enables only rules-of-hooks and exhaustive-deps from react-hooks (REACT-6)', () => {
    const hookRules = react().flatMap((config) => Object.keys(config.rules ?? {})).filter((rule) => rule.startsWith('react-hooks/'));
    expect(hookRules.sort()).toEqual(['react-hooks/exhaustive-deps', 'react-hooks/rules-of-hooks']);
  });

  describe('severity option', () => {
    const lintWarn = async (file: string, code: string) =>
      (await lintText(react({ severity: 'warn' }), code, file, ROOT)).map((message) => [
        message.ruleId,
        message.severity,
      ]);

    it('downgrades exhaustive-deps and our own rules to warnings', async () => {
      const code =
        'import { useEffect } from "react";\nexport function usePlants(id: string) {\n  useEffect(() => {\n    void id;\n  }, []);\n}\n';
      expect(await lintWarn(HOOK, code)).toContainEqual(['react-hooks/exhaustive-deps', 1]);
      expect(await lintWarn(COMPONENT, 'export interface Props { id: string }\n')).toContainEqual([
        '@typescript-eslint/naming-convention',
        1,
      ]);
    });

    it('keeps rules-of-hooks an error (not a downgradeable warn)', async () => {
      const code = 'import { useState } from "react";\nexport function usePlants(on: boolean) {\n  if (on) useState(0);\n}\n';
      expect(await lintWarn(HOOK, code)).toContainEqual(['react-hooks/rules-of-hooks', 2]);
    });

    it('leaves upstream preset severities untouched', async () => {
      expect(await lintWarn(COMPONENT, 'export const List = () => <ul>{[1].map((n) => <li>{n}</li>)}</ul>;\n')).toContainEqual([
        'react/jsx-key',
        2,
      ]);
      expect(await lintWarn(COMPONENT, 'export const Photo = () => <img src="a.png" />;\n')).toContainEqual([
        'jsx-a11y/alt-text',
        2,
      ]);
    });
  });
});
