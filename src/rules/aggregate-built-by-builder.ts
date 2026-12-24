import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';

const AGGREGATE_MODULE = /\.aggregate(\.[cm]?[jt]s)?$/;

/**
 * DDD-26: only the builder constructs an aggregate (its files are exempted by config). An aggregate is
 * recognised by the module it comes from, because class names have no uniform suffix.
 */
export const aggregateBuiltByBuilder = createRule({
  name: 'aggregate-built-by-builder',
  meta: {
    type: 'problem',
    docs: { description: 'Only its builder constructs an aggregate (DDD-26).' },
    schema: [],
    messages: {
      useBuilder:
        'DDD-26: an aggregate is built only by its builder; inject `I{Name}BuilderFactory` and call `create()`.',
    },
  },
  defaultOptions: [],
  create(context) {
    /** Reports `new X()` for every binding the node declares; scope analysis covers renames and shadowing. */
    const checkBindings = (node: TSESTree.Node): void => {
      for (const variable of context.sourceCode.getDeclaredVariables!(node)) {
        for (const { identifier } of variable.references) {
          const { parent } = identifier;
          if (parent?.type === AST_NODE_TYPES.NewExpression && parent.callee === identifier) {
            context.report({ node: parent, messageId: 'useBuilder' });
          }
        }
      }
    };
    const isAggregateFile = AGGREGATE_MODULE.test(context.filename);

    return {
      ImportDeclaration(node) {
        if (AGGREGATE_MODULE.test(node.source.value)) checkBindings(node);
      },
      ClassDeclaration(node) {
        if (isAggregateFile) checkBindings(node);
      },
      NewExpression(node) {
        if (isAggregateFile && node.callee.type === AST_NODE_TYPES.ThisExpression) {
          context.report({ node, messageId: 'useBuilder' });
        }
      },
    };
  },
});
