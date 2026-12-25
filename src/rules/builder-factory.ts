import { basename } from 'node:path';

import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { literalValue, unwrap } from './ast.js';
import { createRule } from './create-rule.js';
import { pascalCase } from './file-names.js';
import { memberName } from './type-names.js';

type Kind = 'class' | 'type' | 'token';

interface IExport {
  /** Undefined for a default export, `export *` or a destructured constant. */
  name?: string | undefined;
  kind?: Kind | undefined;
  node: TSESTree.Node;
  declaration?: TSESTree.Node;
}

/** What a declaration adds to the file; `kind` is undefined for one a factory file never exports. */
function declared(statement: TSESTree.Node): IExport[] {
  switch (statement.type) {
    case AST_NODE_TYPES.ClassDeclaration:
      return [{ name: statement.id?.name, kind: 'class', node: statement, declaration: statement }];
    case AST_NODE_TYPES.TSInterfaceDeclaration:
    case AST_NODE_TYPES.TSTypeAliasDeclaration:
      return [{ name: statement.id.name, kind: 'type', node: statement, declaration: statement }];
    case AST_NODE_TYPES.VariableDeclaration:
      return statement.declarations.map((declaration) => ({
        name: declaration.id.type === AST_NODE_TYPES.Identifier ? declaration.id.name : undefined,
        kind: statement.kind === 'const' ? 'token' : undefined,
        node: declaration,
        declaration,
      }));
    default:
      return [{ node: statement }];
  }
}

const specifierName = (node: TSESTree.Identifier | TSESTree.StringLiteral): string =>
  node.type === AST_NODE_TYPES.Identifier ? node.name : node.value;

/** Everything the file exports, in its declaration or by a separate `export { X }`. */
function exportsOf(program: TSESTree.Program): IExport[] {
  const locals = program.body.flatMap(declared);
  return program.body.flatMap((statement): IExport[] => {
    if (statement.type === AST_NODE_TYPES.ExportNamedDeclaration) {
      if (statement.declaration) return declared(statement.declaration);
      return statement.specifiers.map((specifier) => {
        const local = statement.source
          ? undefined
          : locals.find(({ name }) => name !== undefined && name === specifierName(specifier.local));
        return { ...local, name: specifierName(specifier.exported), node: specifier };
      });
    }
    if (statement.type === AST_NODE_TYPES.ExportDefaultDeclaration) {
      const [local] = declared(statement.declaration);
      return [{ ...local, name: undefined, node: statement }];
    }
    return statement.type === AST_NODE_TYPES.ExportAllDeclaration ? [{ node: statement }] : [];
  });
}

/** `Symbol('{name}')`, with its own name as a literal text. */
function isToken(declaration: TSESTree.Node | undefined, name: string): boolean {
  const init = declaration?.type === AST_NODE_TYPES.VariableDeclarator ? unwrap(declaration.init) : undefined;
  return (
    init?.type === AST_NODE_TYPES.CallExpression &&
    init.callee.type === AST_NODE_TYPES.Identifier &&
    init.callee.name === 'Symbol' &&
    literalValue(init.arguments[0]) === name
  );
}

/** The body is `return new {builder}();` and nothing else. */
function onlyReturnsNew(method: TSESTree.MethodDefinition, builder: string): boolean {
  const statements = method.value.body?.body ?? [];
  const [statement] = statements;
  const value = statement?.type === AST_NODE_TYPES.ReturnStatement ? statement.argument : undefined;
  return (
    statements.length === 1 &&
    value?.type === AST_NODE_TYPES.NewExpression &&
    value.callee.type === AST_NODE_TYPES.Identifier &&
    value.callee.name === builder &&
    value.arguments.length === 0
  );
}

/**
 * DDD-26: the factory is what gets injected, so it is shared by every request. Any state in it brings
 * back the shared builder it exists to avoid. Applied only to `*-builder.factory.ts` files by config.
 */
export const builderFactory = createRule({
  name: 'builder-factory',
  meta: {
    type: 'problem',
    docs: { description: 'A builder factory file exports its class, its type and its token, and the factory holds no state (DDD-26).' },
    schema: [],
    messages: {
      missing: 'DDD-26: a builder factory file exports the {{what}} `{{name}}`, named after the file.',
      extra: 'DDD-26: a builder factory file exports only `{{class}}`, `{{type}}` and `{{token}}`.',
      token: "DDD-26: the token is a symbol with its own name as a literal text: `Symbol('{{name}}')`.",
      state: 'DDD-26: a builder factory is shared by every request, so it has no instance properties and no constructor parameters.',
      create: 'DDD-26: a builder factory has a method `create()` that only does `return new {{builder}}();`.',
    },
  },
  defaultOptions: [],
  create(context) {
    const file = basename(context.filename).replace(/-builder\.factory\.ts$/, '');
    const builder = `${pascalCase(file)}Builder`;
    const names: Record<Kind, string> = {
      class: `${builder}Factory`,
      type: `I${builder}Factory`,
      token: `${file.replaceAll('-', '_').toUpperCase()}_BUILDER_FACTORY_TOKEN`,
    };
    const labels: Record<Kind, string> = { class: 'class', type: 'type or interface', token: 'constant' };

    const checkClass = (node: TSESTree.Node | undefined): void => {
      if (node?.type !== AST_NODE_TYPES.ClassDeclaration) return;
      for (const member of node.body.body) {
        if (
          (member.type === AST_NODE_TYPES.PropertyDefinition ||
            member.type === AST_NODE_TYPES.AccessorProperty ||
            member.type === AST_NODE_TYPES.TSAbstractPropertyDefinition ||
            member.type === AST_NODE_TYPES.TSAbstractAccessorProperty) &&
          !member.static
        ) {
          context.report({ node: member, messageId: 'state' });
        } else if (member.type === AST_NODE_TYPES.MethodDefinition && member.kind === 'constructor') {
          for (const param of member.value.params) context.report({ node: param, messageId: 'state' });
        }
      }
      const create = node.body.body.find(
        (member): member is TSESTree.MethodDefinition =>
          member.type === AST_NODE_TYPES.MethodDefinition &&
          member.kind === 'method' &&
          !member.static &&
          memberName(member) === 'create',
      );
      if (!create || !onlyReturnsNew(create, builder)) {
        context.report({ node: create ?? node.id ?? node, messageId: 'create', data: { builder } });
      }
    };

    return {
      Program(program) {
        const exported = exportsOf(program);
        // The export of each kind: the one with the right name or, to report one error and not two, the first.
        const found = (Object.keys(names) as Kind[]).map((kind) => {
          const ofKind = exported.filter((item) => item.kind === kind);
          const match = ofKind.find(({ name }) => name === names[kind]) ?? ofKind[0];
          if (match?.name !== names[kind]) {
            context.report({ node: match?.node ?? program, messageId: 'missing', data: { what: labels[kind], name: names[kind] } });
          }
          if (kind === 'token' && match && !isToken(match.declaration, names.token)) {
            context.report({ node: match.node, messageId: 'token', data: { name: names.token } });
          }
          if (kind === 'class') checkClass(match?.declaration);
          return match;
        });
        for (const item of exported.filter((candidate) => !found.includes(candidate))) {
          context.report({ node: item.node, messageId: 'extra', data: names });
        }
      },
    };
  },
});
