import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';
import { typeReferenceName } from './type-names.js';

/** The constructor parameter itself, unwrapping `private readonly x: T` parameter properties. */
function parameterOf(param: TSESTree.Parameter): TSESTree.Parameter {
  return param.type === AST_NODE_TYPES.TSParameterProperty ? param.parameter : param;
}

/**
 * DDD-26: a stateful builder shared by concurrent callers overwrites itself. Builders are never
 * injected; their stateless factory (`I{Name}BuilderFactory`) is.
 */
export const noInjectedBuilder = createRule({
  name: 'no-injected-builder',
  meta: {
    type: 'problem',
    docs: { description: 'Inject builder factories, never builders (DDD-26).' },
    schema: [],
    messages: {
      injectFactory: 'DDD-26: never inject a builder; inject its factory (`I{Name}BuilderFactory`) and call `create()`.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      MethodDefinition(node) {
        if (node.kind !== 'constructor') return;
        for (const param of node.value.params) {
          const target = parameterOf(param);
          const annotation = 'typeAnnotation' in target ? target.typeAnnotation?.typeAnnotation : undefined;
          if (typeReferenceName(annotation)?.endsWith('Builder')) {
            context.report({ node: param, messageId: 'injectFactory' });
          }
        }
      },
    };
  },
});
