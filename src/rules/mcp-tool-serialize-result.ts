import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { isExported } from './ast.js';
import { createRule } from './create-rule.js';
import { memberName } from './type-names.js';

function serializesResult(member: TSESTree.ClassElement): boolean {
  if (memberName(member) !== 'serializeResult') return false;
  if (member.type === AST_NODE_TYPES.MethodDefinition) return !member.static;
  return member.type === AST_NODE_TYPES.PropertyDefinition && !member.static && member.value !== null;
}

/**
 * DDD-20: `serializeResult` is optional in the `IMcpTool` of ddd-kit, and without it the whole result
 * is written as JSON, so a tool would answer with the model of the application.
 */
export const mcpToolSerializeResult = createRule({
  name: 'mcp-tool-serialize-result',
  meta: {
    type: 'problem',
    docs: { description: 'An MCP tool declares `serializeResult` (DDD-20).' },
    schema: [],
    messages: {
      missing:
        'DDD-20: declare `serializeResult` in the tool and build a response DTO there with a mapper; without it the whole result is written as JSON.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      ClassDeclaration(node) {
        if (!isExported(node, context.sourceCode.ast) || node.body.body.some(serializesResult)) return;
        context.report({ node: node.id ?? node, messageId: 'missing' });
      },
    };
  },
});
