import { ESLintUtils } from '@typescript-eslint/utils';

export const createRule = ESLintUtils.RuleCreator(
  (name) => `https://github.com/JSisques/eslint-config/blob/main/docs/rules.md#${name}`,
);
