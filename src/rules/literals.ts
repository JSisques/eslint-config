import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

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
