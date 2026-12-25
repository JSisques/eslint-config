import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';
import { typeReferenceName } from './type-names.js';

/** The constructor parameter itself, unwrapping `private readonly x: T` parameter properties. */
function parameterOf(param: TSESTree.Parameter): TSESTree.Parameter {
  return param.type === AST_NODE_TYPES.TSParameterProperty ? param.parameter : param;
}

/** `@Inject()`, with or without a token. */
function isInject({ expression }: TSESTree.Decorator): boolean {
  return (
    expression.type === AST_NODE_TYPES.CallExpression &&
    expression.callee.type === AST_NODE_TYPES.Identifier &&
    expression.callee.name === 'Inject'
  );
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
    const isBuilder = (annotation: TSESTree.TSTypeAnnotation | undefined): boolean =>
      typeReferenceName(annotation?.typeAnnotation)?.endsWith('Builder') ?? false;

    return {
      PropertyDefinition(node) {
        if (node.decorators.some(isInject) && isBuilder(node.typeAnnotation)) {
          context.report({ node, messageId: 'injectFactory' });
        }
      },
      MethodDefinition(node) {
        if (node.kind !== 'constructor') return;
        for (const param of node.value.params) {
          const target = parameterOf(param);
          if ('typeAnnotation' in target && isBuilder(target.typeAnnotation)) {
            context.report({ node: param, messageId: 'injectFactory' });
          }
        }
      },
    };
  },
});
