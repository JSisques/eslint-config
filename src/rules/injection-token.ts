import { AST_NODE_TYPES } from '@typescript-eslint/utils';

import { exportedDeclarations, isSymbolOf } from './ast.js';
import { createRule } from './create-rule.js';
import { fileWords } from './file-name.js';

/**
 * DDD-40: a contract is injected by its token, exported next to it. The token carries its own name, so
 * an error of the container says which provider is missing.
 */
export const injectionToken = createRule<[{ required: boolean }], 'missing' | 'symbol'>({
  name: 'injection-token',
  meta: {
    type: 'problem',
    docs: { description: 'A repository or a port exports its injection token, named after the file (DDD-40).' },
    schema: [
      {
        type: 'object',
        properties: { required: { type: 'boolean' } },
        required: ['required'],
        additionalProperties: false,
      },
    ],
    messages: {
      missing: "DDD-40: this file exports its token: `export const {{expected}} = Symbol('{{expected}}')`.",
      symbol: "DDD-40: a token is a symbol with its own name as a literal text: `Symbol('{{expected}}')`.",
    },
  },
  defaultOptions: [{ required: true }],
  create(context, [{ required }]) {
    const expected = `${fileWords(context.filename).join('_').toUpperCase()}_TOKEN`;
    return {
      Program(program) {
        const token = exportedDeclarations(program).find(
          ({ name, node }) => name === expected && node.type === AST_NODE_TYPES.VariableDeclarator,
        )?.node;
        if (token?.type === AST_NODE_TYPES.VariableDeclarator) {
          if (!isSymbolOf(token.init, expected)) context.report({ node: token, messageId: 'symbol', data: { expected } });
        } else if (required) {
          context.report({ node: program, messageId: 'missing', data: { expected } });
        }
      },
    };
  },
});
