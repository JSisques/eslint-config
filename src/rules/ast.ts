import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

type ClassNode = TSESTree.ClassDeclarationWithName | TSESTree.ClassDeclarationWithOptionalName;

/** Exported in its declaration or by a separate `export { X }` / `export default X`. */
export function isExported(node: ClassNode, program: TSESTree.Program): boolean {
  if (
    node.parent.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    node.parent.type === AST_NODE_TYPES.ExportDefaultDeclaration
  ) {
    return true;
  }
  const isOwnName = (name: TSESTree.Node): boolean =>
    name.type === AST_NODE_TYPES.Identifier && name.name === node.id?.name;
  return program.body.some(
    (statement) =>
      (statement.type === AST_NODE_TYPES.ExportNamedDeclaration &&
        !statement.source &&
        statement.specifiers.some((specifier) => isOwnName(specifier.local))) ||
      (statement.type === AST_NODE_TYPES.ExportDefaultDeclaration && isOwnName(statement.declaration)),
  );
}

/** The value itself, without `as` or `satisfies`. */
export function unwrap(node: TSESTree.Node | null | undefined): TSESTree.Node | null | undefined {
  return node?.type === AST_NODE_TYPES.TSAsExpression || node?.type === AST_NODE_TYPES.TSSatisfiesExpression
    ? unwrap(node.expression)
    : node;
}

/** The value of a literal, or undefined for anything that cannot be read without running it. */
export function literalValue(node: TSESTree.Node | null | undefined): unknown {
  const value = unwrap(node);
  return value?.type === AST_NODE_TYPES.Literal ? value.value : undefined;
}

/** `Symbol('{text}')`, with the text written as a literal. */
export function isSymbolOf(node: TSESTree.Node | null | undefined, text: string): boolean {
  const value = unwrap(node);
  return (
    value?.type === AST_NODE_TYPES.CallExpression &&
    value.callee.type === AST_NODE_TYPES.Identifier &&
    value.callee.name === 'Symbol' &&
    literalValue(value.arguments[0]) === text
  );
}

interface IExportedDeclaration {
  /** The name other modules import. */
  name: string;
  node: TSESTree.Node;
}

/** The declarations of a statement, one for each variable of a `const a = 1, b = 2`. */
function declarationsOf(node: TSESTree.Node): IExportedDeclaration[] {
  if (node.type === AST_NODE_TYPES.VariableDeclaration) return node.declarations.flatMap(declarationsOf);
  return 'id' in node && node.id?.type === AST_NODE_TYPES.Identifier ? [{ name: node.id.name, node }] : [];
}

/** Named exports declared in the file, in their declaration or by a separate `export { X }`. */
export function exportedDeclarations(program: TSESTree.Program): IExportedDeclaration[] {
  const local = program.body.flatMap(declarationsOf);
  return program.body.flatMap((statement) => {
    if (statement.type !== AST_NODE_TYPES.ExportNamedDeclaration || statement.source) return [];
    if (statement.declaration) return declarationsOf(statement.declaration);
    return statement.specifiers.flatMap(({ local: { name: localName }, exported }) => {
      const name = exported.type === AST_NODE_TYPES.Identifier ? exported.name : exported.value;
      return local.filter((declaration) => declaration.name === localName).map(({ node }) => ({ name, node }));
    });
  });
}
