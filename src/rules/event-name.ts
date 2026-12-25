import { AST_NODE_TYPES } from '@typescript-eslint/utils';

import { isExported, literalValue } from './ast.js';
import { createRule } from './create-rule.js';
import { memberName } from './type-names.js';

const UPPER_SNAKE_CASE = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/;

/**
 * DDD-36: `EVENT_NAME` is the stable name an event is stored and routed by. TypeScript cannot require a
 * static member in a subclass. It is not compared with the class: a renamed class keeps the old value.
 */
export const eventName = createRule({
  name: 'event-name',
  meta: {
    type: 'problem',
    docs: { description: 'A domain event declares its stable name in `EVENT_NAME` (DDD-36).' },
    schema: [],
    messages: {
      missing: "DDD-36: add `static readonly EVENT_NAME = '{NAME}';` to the event.",
      declaration: "DDD-36: declare the name of an event as `static readonly EVENT_NAME = '{NAME}';`.",
      value: 'DDD-36: `EVENT_NAME` is a literal text in UPPER_SNAKE_CASE.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      ClassDeclaration(node) {
        if (node.abstract || !isExported(node, context.sourceCode.ast)) return;
        const member = node.body.body.find((element) => memberName(element) === 'EVENT_NAME');
        if (!member) {
          context.report({ node: node.id ?? node, messageId: 'missing' });
        } else if (member.type !== AST_NODE_TYPES.PropertyDefinition || !member.static || !member.readonly || !member.value) {
          context.report({ node: member, messageId: 'declaration' });
        } else {
          const name = literalValue(member.value);
          if (typeof name !== 'string' || !UPPER_SNAKE_CASE.test(name)) {
            context.report({ node: member.value, messageId: 'value' });
          }
        }
      },
    };
  },
});
