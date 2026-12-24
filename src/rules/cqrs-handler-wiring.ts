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

/** The `IQueryHandler` of ddd-kit takes the result from the query, so it has no second type argument. */
function importsFromDddKit(program: TSESTree.Program, name: string): boolean {
  return program.body.some(
    (node) =>
      node.type === AST_NODE_TYPES.ImportDeclaration &&
      node.source.value.startsWith('@jsisques/ddd-kit/') &&
      node.specifiers.some(({ local }) => local.name === name),
  );
}

/**
 * NEST-1: handlers are wired with `@nestjs/cqrs` or `@jsisques/nestjs-kit/cqrs`. `{Name}Handler` is decorated with
 * `@CommandHandler({Name}Command)` / `@QueryHandler({Name}Query)` and implements
 * `ICommandHandler<{Name}Command>` / `IQueryHandler<{Name}Query, PaginatedResult<...>>`; the second
 * type argument enforces DDD-5 at the type level. The contract of ddd-kit is `IQueryHandler<{Name}Query>`.
 */
export const cqrsHandlerWiring = createRule<[{ kind: Kind }], 'decorator' | 'implements'>({
  name: 'cqrs-handler-wiring',
  meta: {
    type: 'problem',
    docs: { description: 'CQRS handlers use the decorator and interface for their message (NEST-1).' },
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
    const oneArgument = kind === 'command' || importsFromDddKit(context.sourceCode.ast, wiring.contract);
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

        const contract = `${wiring.contract}<${message}${oneArgument ? '' : ', PaginatedResult<...>'}>`;
        const implemented = node.implements.some((clause) => {
          if (identifierName(clause.expression) !== wiring.contract) return false;
          const [first, second] = clause.typeArguments?.params ?? [];
          if (typeReferenceName(first) !== message) return false;
          return oneArgument || typeReferenceName(second) === 'PaginatedResult';
        });
        if (!implemented) context.report({ node: node.id ?? node, messageId: 'implements', data: { contract } });
      },
    };
  },
});
