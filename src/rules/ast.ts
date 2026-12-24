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
