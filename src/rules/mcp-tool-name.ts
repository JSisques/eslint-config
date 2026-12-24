import { basename, dirname } from 'node:path';

import { AST_NODE_TYPES } from '@typescript-eslint/utils';

import { isExported, literalValue } from './ast.js';
import { createRule } from './create-rule.js';
import { memberName } from './type-names.js';

/** DDD-19: the name an MCP client sees is the one of the use case, so it is read from the folder. */
export const mcpToolName = createRule({
  name: 'mcp-tool-name',
  meta: {
    type: 'problem',
    docs: { description: 'The published name of an MCP tool is a literal text, the same as its folder (DDD-19).' },
    schema: [],
    messages: {
      name: 'DDD-19: the `name` of the tool is a literal text, the same as its folder: `{{expected}}`.',
    },
  },
  defaultOptions: [],
  create(context) {
    const expected = basename(dirname(context.filename));
    return {
      ClassDeclaration(node) {
        if (!isExported(node, context.sourceCode.ast)) return;
        const name = node.body.body.find((member) => memberName(member) === 'name' && !('static' in member && member.static));
        const value = name?.type === AST_NODE_TYPES.PropertyDefinition ? name.value : undefined;
        if (literalValue(value) !== expected) {
          context.report({ node: name ?? node, messageId: 'name', data: { expected } });
        }
      },
    };
  },
});
