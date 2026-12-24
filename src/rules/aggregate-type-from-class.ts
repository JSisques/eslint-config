import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';

interface IOptions {
  /** `class` in an aggregate, which gives its own name; `props` in an event, which receives it. */
  from: 'class' | 'props';
}

/** Names of the classes declared at the top level of the file, exported or not. */
function classNames(program: TSESTree.Program): string[] {
  return program.body.flatMap((statement) => {
    const declaration =
      statement.type === AST_NODE_TYPES.ExportNamedDeclaration || statement.type === AST_NODE_TYPES.ExportDefaultDeclaration
        ? statement.declaration
        : statement;
    return declaration?.type === AST_NODE_TYPES.ClassDeclaration && declaration.id ? [declaration.id.name] : [];
  });
}

/** `{object}.{property}`, for one of the given objects. */
const isMember = (node: TSESTree.Node, objects: string[], property: string): boolean =>
  node.type === AST_NODE_TYPES.MemberExpression &&
  !node.computed &&
  node.object.type === AST_NODE_TYPES.Identifier &&
  objects.includes(node.object.name) &&
  node.property.type === AST_NODE_TYPES.Identifier &&
  node.property.name === property;

const isAggregateType = (key: TSESTree.PropertyName): boolean =>
  (key.type === AST_NODE_TYPES.Identifier && key.name === 'aggregateType') ||
  (key.type === AST_NODE_TYPES.Literal && key.value === 'aggregateType');

/**
 * DDD-36: `aggregateType` is the name of the aggregate class, so the class gives it. The event receives
 * it in its props: importing the aggregate, which imports the event, would be a cycle.
 */
export const aggregateTypeFromClass = createRule<[IOptions], 'fromClass' | 'fromProps'>({
  name: 'aggregate-type-from-class',
  meta: {
    type: 'problem',
    docs: { description: 'The aggregate gives `aggregateType` with the name of its class (DDD-36).' },
    schema: [
      {
        type: 'object',
        properties: { from: { type: 'string', enum: ['class', 'props'] } },
        required: ['from'],
        additionalProperties: false,
      },
    ],
    messages: {
      fromClass: 'DDD-36: write `aggregateType: {{name}}.name`, with the class of this file.',
      fromProps: 'DDD-36: write `aggregateType: props.aggregateType`; the aggregate gives it.',
    },
  },
  defaultOptions: [{ from: 'class' }],
  create(context, [{ from }]) {
    const classes = classNames(context.sourceCode.ast);
    return {
      'ObjectExpression > Property'(node: TSESTree.Property) {
        if (!isAggregateType(node.key)) return;
        if (from === 'props') {
          if (!isMember(node.value, ['props'], 'aggregateType')) context.report({ node, messageId: 'fromProps' });
        } else if (!isMember(node.value, classes, 'name')) {
          context.report({ node, messageId: 'fromClass', data: { name: classes[0] ?? '{Name}Aggregate' } });
        }
      },
    };
  },
});
