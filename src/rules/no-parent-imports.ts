import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';

const PARENT = /^(\.\/)*\.\.(\/|$)/;

/**
 * DDD-32: a module of another folder is imported through the path alias. A rule of our own, because
 * `no-restricted-imports` is already set for some folders and each config replaces its options.
 */
export const noParentImports = createRule({
  name: 'no-parent-imports',
  meta: {
    type: 'problem',
    docs: { description: 'Import modules of other folders through the path alias, not with `../` (DDD-32).' },
    schema: [],
    messages: {
      alias: 'DDD-32: import `{{source}}` through the path alias of `src/`, such as `@/...`; only `./` is relative.',
    },
  },
  defaultOptions: [],
  create(context) {
    const check = (source: TSESTree.Node | null): void => {
      if (source?.type === AST_NODE_TYPES.Literal && typeof source.value === 'string' && PARENT.test(source.value)) {
        context.report({ node: source, messageId: 'alias', data: { source: source.value } });
      }
    };
    return {
      ImportDeclaration: (node) => check(node.source),
      ExportNamedDeclaration: (node) => check(node.source),
      ExportAllDeclaration: (node) => check(node.source),
      ImportExpression: (node) => check(node.source),
      TSImportType: (node) => check(node.source),
    };
  },
});
