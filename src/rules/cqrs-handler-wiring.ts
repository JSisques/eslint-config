import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';
import { typeReferenceName } from './type-names.js';

type Kind = 'command' | 'query';

const WIRING: Record<Kind, { decorator: string; contract: string; suffix: string }> = {
  command: { decorator: 'CommandHandler', contract: 'ICommandHandler', suffix: 'Command' },
  query: { decorator: 'QueryHandler', contract: 'IQueryHandler', suffix: 'Query' },
};

function identifierName(node: TSESTree.Node | undefined): string | undefined {
  return node?.type === AST_NODE_TYPES.Identifier ? node.name : undefined;
}

/**
 * NEST-1: handlers are wired with `@nestjs/cqrs`. `{Name}Handler` is decorated with
 * `@CommandHandler({Name}Command)` / `@QueryHandler({Name}Query)` and implements
 * `ICommandHandler<{Name}Command>` / `IQueryHandler<{Name}Query, PaginatedResult<...>>`; the second
 * type argument enforces DDD-5 at the type level.
 */
export const cqrsHandlerWiring = createRule<[{ kind: Kind }], 'decorator' | 'implements'>({
  name: 'cqrs-handler-wiring',
  meta: {
    type: 'problem',
    docs: { description: 'CQRS handlers use the @nestjs/cqrs decorator and interface for their message (NEST-1).' },
    schema: [
      {
        type: 'object',
        properties: { kind: { type: 'string', enum: ['command', 'query'] } },
        required: ['kind'],
        additionalProperties: false,
      },
    ],
    messages: {
      decorator: 'NEST-1: decorate the handler with `@{{decorator}}({{message}})`.',
      implements: 'NEST-1: the handler implements `{{contract}}`.',
    },
  },
  defaultOptions: [{ kind: 'command' }],
  create(context, [{ kind }]) {
    const wiring = WIRING[kind];
    return {
      ClassDeclaration(node) {
        const className = node.id?.name;
        if (!className?.endsWith('Handler')) return;
        const message = `${className.slice(0, -'Handler'.length)}${wiring.suffix}`;

        const decorated = node.decorators.some(({ expression }) => {
          if (expression.type !== AST_NODE_TYPES.CallExpression) return false;
          return identifierName(expression.callee) === wiring.decorator && identifierName(expression.arguments[0]) === message;
        });
        if (!decorated) {
          context.report({ node: node.id ?? node, messageId: 'decorator', data: { decorator: wiring.decorator, message } });
        }

        const contract =
          kind === 'command' ? `ICommandHandler<${message}>` : `IQueryHandler<${message}, PaginatedResult<...>>`;
        const implemented = node.implements.some((clause) => {
          if (identifierName(clause.expression) !== wiring.contract) return false;
          const [first, second] = clause.typeArguments?.params ?? [];
          if (typeReferenceName(first) !== message) return false;
          return kind === 'command' || typeReferenceName(second) === 'PaginatedResult';
        });
        if (!implemented) context.report({ node: node.id ?? node, messageId: 'implements', data: { contract } });
      },
    };
  },
});
