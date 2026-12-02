import { AST_NODE_TYPES } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';

/**
 * DDD-8: constructors of props kinds (DDD-9) take exactly one parameter, an object typed by an
 * interface, so access is named and order-independent. Applied only to props kinds by config;
 * injection kinds (handlers, services, adapters) keep one parameter per dependency.
 */
export const propsConstructor = createRule({
  name: 'props-constructor',
  meta: {
    type: 'suggestion',
    docs: { description: 'Props constructors take one interface-typed object (DDD-8).' },
    schema: [],
    messages: {
      singleProps: 'DDD-8: the constructor takes exactly one `props` parameter.',
      interfaceTyped: 'DDD-8: type the `props` parameter with an interface (for example `props: IPlantProps`).',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      MethodDefinition(node) {
        if (node.kind !== 'constructor') return;
        const params = node.value.params;
        if (params.length !== 1) {
          context.report({ node: node.key, messageId: 'singleProps' });
          return;
        }
        const [param] = params;
        const typed =
          param?.type === AST_NODE_TYPES.Identifier &&
          param.typeAnnotation?.typeAnnotation.type === AST_NODE_TYPES.TSTypeReference;
        if (!typed) context.report({ node: param ?? node.key, messageId: 'interfaceTyped' });
      },
    };
  },
});
