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
  return !!node.id && isNameExported(node.id.name, program);
}

/** Exported by a separate `export { X }` / `export default X`. */
export function isNameExported(exported: string, program: TSESTree.Program): boolean {
  const isOwnName = (name: TSESTree.Node): boolean =>
    name.type === AST_NODE_TYPES.Identifier && name.name === exported;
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
