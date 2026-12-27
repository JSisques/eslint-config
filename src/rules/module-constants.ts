import { ASTUtils, AST_NODE_TYPES, type TSESLint, type TSESTree } from '@typescript-eslint/utils';

import { TRANSPORT_PROTOCOLS } from '../ddd/lists.js';
import { unwrap } from './ast.js';
import { createRule } from './create-rule.js';

const PROPERTIES = new Set(['imports', 'controllers', 'providers', 'exports']);

/** Closed list of names (NEST-4). Adding one loosens the rule: `feat:`. */
const NAMES = [
  'COMMAND_HANDLERS',
  'QUERY_HANDLERS',
  'EVENT_HANDLERS',
  'APPLICATION_SERVICES',
  'DOMAIN_BUILDERS',
  'DOMAIN_SERVICES',
  'INFRASTRUCTURE_MODULES',
  'INFRASTRUCTURE_ENTITIES',
  'INFRASTRUCTURE_MAPPERS',
  'INFRASTRUCTURE_REPOSITORIES',
  'INFRASTRUCTURE_ADAPTERS',
  // The only protocols with a `controllers/` folder (DDD-9).
  'REST_CONTROLLERS',
  'GRPC_CONTROLLERS',
  ...TRANSPORT_PROTOCOLS.map((protocol) => `${protocol.toUpperCase().replaceAll('-', '_')}_PROVIDERS`),
  'MCP_TOOLS',
  'APP_MODULES',
  'CORE_MODULES',
  'CONTEXT_MODULES',
  'CORE_PROVIDERS',
  'EXPORTS',
];

/** Whether the identifier is the `Module` of `@nestjs/common`, also with another local name. */
function isNestModule(callee: TSESTree.Node, scope: TSESLint.Scope.Scope): boolean {
  if (callee.type !== AST_NODE_TYPES.Identifier) return false;
  const definition = ASTUtils.findVariable(scope, callee)?.defs[0];
  return (
    definition?.node.type === AST_NODE_TYPES.ImportSpecifier &&
    definition.node.imported.type === AST_NODE_TYPES.Identifier &&
    definition.node.imported.name === 'Module' &&
    definition.node.parent.type === AST_NODE_TYPES.ImportDeclaration &&
    definition.node.parent.source.value === '@nestjs/common'
  );
}

/** The declaration of a `const` of the file; undefined for an import, a `let` or an unknown name. */
function constantOf(variable: TSESLint.Scope.Variable | null): TSESTree.VariableDeclarator | undefined {
  const node = variable?.defs[0]?.node;
  return node?.type === AST_NODE_TYPES.VariableDeclarator && node.parent.kind === 'const' ? node : undefined;
}

/** Exported in its declaration or by a separate `export { X }` / `export default X`. */
function isExportedConstant(variable: TSESLint.Scope.Variable, node: TSESTree.VariableDeclarator): boolean {
  return (
    node.parent.parent.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    variable.references.some(({ identifier: { parent } }) =>
      [AST_NODE_TYPES.ExportSpecifier, AST_NODE_TYPES.ExportDefaultDeclaration].includes(parent.type),
    )
  );
}

/**
 * NEST-4: `@Module` only spreads constants of the same file, with names from a closed list. A
 * dynamic module returns its metadata from a method, so it is not checked.
 */
export const moduleConstants = createRule({
  name: 'module-constants',
  meta: {
    type: 'problem',
    docs: { description: 'A NestJS module declares its groups as constants, and `@Module` only spreads them (NEST-4).' },
    schema: [],
    messages: {
      notSpreads: 'NEST-4: `{{property}}` of `@Module` is an array of spreads of constants, such as `[...COMMAND_HANDLERS]`.',
      inline: 'NEST-4: `{{property}}` of `@Module` only has spreads of constants; move this to a constant of the file.',
      notDeclared: 'NEST-4: declare `{{name}}` as a `const` in this file.',
      exported: 'NEST-4: `{{name}}` belongs to this module; do not export it.',
      notArray: 'NEST-4: `{{name}}` is declared with an array literal.',
      unknownName: 'NEST-4: `{{name}}` is not a name of a group. Valid names: {{names}}.',
    },
  },
  defaultOptions: [],
  create(context) {
    const checkConstant = (identifier: TSESTree.Identifier) => {
      const { name } = identifier;
      const variable = ASTUtils.findVariable(context.sourceCode.getScope(identifier), identifier);
      const constant = constantOf(variable);
      if (!variable || !constant) {
        context.report({ node: identifier, messageId: 'notDeclared', data: { name } });
        return;
      }
      if (isExportedConstant(variable, constant)) {
        context.report({ node: identifier, messageId: 'exported', data: { name } });
      }
      if (constant.id.type !== AST_NODE_TYPES.Identifier || unwrap(constant.init)?.type !== AST_NODE_TYPES.ArrayExpression) {
        context.report({ node: identifier, messageId: 'notArray', data: { name } });
      }
      if (!NAMES.includes(name)) {
        context.report({ node: identifier, messageId: 'unknownName', data: { name, names: NAMES.join(', ') } });
      }
    };

    const checkProperty = (node: TSESTree.Property, property: string) => {
      const value = unwrap(node.value);
      if (value?.type !== AST_NODE_TYPES.ArrayExpression) {
        context.report({ node: node.value, messageId: 'notSpreads', data: { property } });
        return;
      }
      for (const element of value.elements) {
        if (element?.type === AST_NODE_TYPES.SpreadElement && element.argument.type === AST_NODE_TYPES.Identifier) {
          checkConstant(element.argument);
        } else {
          context.report({ node: element ?? value, messageId: 'inline', data: { property } });
        }
      }
    };

    return {
      Decorator({ expression }) {
        if (expression.type !== AST_NODE_TYPES.CallExpression) return;
        if (!isNestModule(expression.callee, context.sourceCode.getScope(expression))) return;
        const metadata = expression.arguments[0];
        if (metadata?.type !== AST_NODE_TYPES.ObjectExpression) return;
        for (const node of metadata.properties) {
          if (node.type !== AST_NODE_TYPES.Property) continue;
          const property = ASTUtils.getPropertyName(node);
          if (property !== null && PROPERTIES.has(property)) checkProperty(node, property);
        }
      },
    };
  },
});
