import { basename } from 'node:path';

import { AST_NODE_TYPES } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';
import { literalValue } from './literals.js';

/** `note-create` → `NoteCreateInput`. */
function inputName(useCase: string): string {
  const words = useCase.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  return `${words.join('')}Input`;
}

/** DDD-19: without a name of its own, GraphQL publishes the one of the class, `NoteCreateGraphqlRequestDto`. */
export const graphqlInputName = createRule({
  name: 'graphql-input-name',
  meta: {
    type: 'problem',
    docs: { description: 'The published name of a GraphQL input is a literal text taken from its file (DDD-19).' },
    schema: [],
    messages: {
      name: "DDD-19: the first argument of `@InputType` is a literal text taken from the file: `'{{expected}}'`.",
    },
  },
  defaultOptions: [],
  create(context) {
    const expected = inputName(basename(context.filename).replace(/-graphql\.request\.dto\.ts$/, ''));
    return {
      Decorator({ expression }) {
        if (
          expression.type === AST_NODE_TYPES.CallExpression &&
          expression.callee.type === AST_NODE_TYPES.Identifier &&
          expression.callee.name === 'InputType' &&
          literalValue(expression.arguments[0]) !== expected
        ) {
          context.report({ node: expression, messageId: 'name', data: { expected } });
        }
      },
    };
  },
});
