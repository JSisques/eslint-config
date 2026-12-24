import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';
import { firstTypeArgument, returnTypeOf, typeReferenceName } from './type-names.js';

/** Decorators of `@nestjs/common` that declare a route. `@Sse()` is not one: it answers with events. */
const ROUTE_DECORATORS = new Set([
  'All',
  'Copy',
  'Delete',
  'Get',
  'Head',
  'Lock',
  'Mkcol',
  'Move',
  'Options',
  'Patch',
  'Post',
  'Propfind',
  'Proppatch',
  'Put',
  'Search',
  'Unlock',
]);

/** Local names of the route decorators imported in the file. */
function importedRouteDecorators(program: TSESTree.Program): Set<string> {
  const names = new Set<string>();
  for (const node of program.body) {
    if (node.type !== AST_NODE_TYPES.ImportDeclaration || node.source.value !== '@nestjs/common') continue;
    for (const specifier of node.specifiers) {
      if (
        specifier.type === AST_NODE_TYPES.ImportSpecifier &&
        specifier.imported.type === AST_NODE_TYPES.Identifier &&
        ROUTE_DECORATORS.has(specifier.imported.name)
      ) {
        names.add(specifier.local.name);
      }
    }
  }
  return names;
}

function isResponseDto(type: TSESTree.TypeNode | undefined): boolean {
  return typeReferenceName(type)?.endsWith('RestResponseDto') ?? false;
}

/** `X[]`, `readonly X[]`, `Array<X>` or `ReadonlyArray<X>` → `X`. */
function arrayElement(type: TSESTree.TypeNode): TSESTree.TypeNode | undefined {
  if (type.type === AST_NODE_TYPES.TSTypeOperator && type.operator === 'readonly' && type.typeAnnotation) {
    return arrayElement(type.typeAnnotation);
  }
  if (type.type === AST_NODE_TYPES.TSArrayType) return type.elementType;
  return ['Array', 'ReadonlyArray'].includes(typeReferenceName(type) ?? '') ? firstTypeArgument(type) : undefined;
}

function isAllowed(type: TSESTree.TypeNode | undefined): boolean {
  if (!type) return false;
  const name = typeReferenceName(type);
  if (name === 'Promise' || name === 'Observable') return isAllowed(firstTypeArgument(type));
  return (
    type.type === AST_NODE_TYPES.TSVoidKeyword ||
    name === 'StreamableFile' ||
    isResponseDto(type) ||
    isResponseDto(arrayElement(type))
  );
}

/**
 * NEST-3: what a route answers is a decision of the API, not the model of the application. Without
 * type information the rule reads the written annotation, and matches the types by name.
 */
export const transportResponseDto = createRule({
  name: 'transport-response-dto',
  meta: {
    type: 'problem',
    docs: { description: 'The routes of a REST controller declare a response DTO as their return type (NEST-3).' },
    schema: [],
    messages: {
      missingAnnotation: 'NEST-3: write the return type of the route; the rule reads the annotation.',
      notResponseDto:
        'NEST-3: a route returns a `*RestResponseDto`, an array of it, `void` or `StreamableFile`, alone or inside `Promise` or `Observable`. Build the DTO with a mapper.',
    },
  },
  defaultOptions: [],
  create(context) {
    const routes = importedRouteDecorators(context.sourceCode.ast);
    return {
      MethodDefinition(node) {
        const isRoute = node.decorators.some(
          ({ expression }) =>
            expression.type === AST_NODE_TYPES.CallExpression &&
            expression.callee.type === AST_NODE_TYPES.Identifier &&
            routes.has(expression.callee.name),
        );
        if (!isRoute) return;
        const returnType = returnTypeOf(node);
        if (!returnType) context.report({ node: node.key, messageId: 'missingAnnotation' });
        else if (!isAllowed(returnType)) context.report({ node: returnType, messageId: 'notResponseDto' });
      },
    };
  },
});
