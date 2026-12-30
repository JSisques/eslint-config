import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';

/**
 * DDD-36: `record` of ddd-kit builds the event from its class and its data, and `DomainEvent` declares
 * `data`. An event only says the type of its data, so any reader finds it in the same property.
 */
export const eventData = createRule({
  name: 'event-data',
  meta: {
    type: 'problem',
    docs: { description: 'An event extends `DomainEvent<TData>`, with no constructor and no instance property (DDD-36).' },
    schema: [],
    messages: {
      constructor: 'DDD-36: an event has no constructor; extend `DomainEvent<TData>` and record it with `this.record({Class}, data)`.',
      property: 'DDD-36: an event has no instance property; write the type of "{{name}}" in `DomainEvent<TData>`.',
      type: 'DDD-36: write the type of the data, `extends DomainEvent<TData>`; it is `DomainEvent<undefined>` for an event without data.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      'MethodDefinition[kind="constructor"]'(node: TSESTree.MethodDefinition) {
        context.report({ node, messageId: 'constructor' });
      },
      'PropertyDefinition[static=false], TSAbstractPropertyDefinition'(
        node: TSESTree.PropertyDefinition | TSESTree.TSAbstractPropertyDefinition,
      ) {
        context.report({ node, messageId: 'property', data: { name: context.sourceCode.getText(node.key) } });
      },
      ClassDeclaration({ superClass, superTypeArguments }) {
        if (superClass?.type === AST_NODE_TYPES.Identifier && superClass.name === 'DomainEvent' && !superTypeArguments) {
          context.report({ node: superClass, messageId: 'type' });
        }
      },
    };
  },
});
