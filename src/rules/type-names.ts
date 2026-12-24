import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

/** Specifier of a value object file (DDD-1), with or without extension. */
export const VALUE_OBJECT_MODULE = /\.vo(\.[cm]?[jt]s)?$/;

/** Name of a type reference (`Foo` or `ns.Foo` → `Foo`), or undefined for other type nodes. */
export function typeReferenceName(node: TSESTree.TypeNode | undefined): string | undefined {
  if (node?.type !== AST_NODE_TYPES.TSTypeReference) return undefined;
  const name = node.typeName;
  if (name.type === AST_NODE_TYPES.Identifier) return name.name;
  if (name.type === AST_NODE_TYPES.TSQualifiedName) return name.right.name;
  return undefined;
}

/** First type argument of a type reference, if any. */
export function firstTypeArgument(node: TSESTree.TypeNode | undefined): TSESTree.TypeNode | undefined {
  return node?.type === AST_NODE_TYPES.TSTypeReference ? node.typeArguments?.params[0] : undefined;
}

/** Unwraps `Promise<T>` into `T`; any other type is returned as is. */
export function unwrapPromise(node: TSESTree.TypeNode | undefined): TSESTree.TypeNode | undefined {
  return typeReferenceName(node) === 'Promise' ? firstTypeArgument(node) : node;
}

/** Return type annotation of a method or of an arrow/function assigned to a class property. */
export function returnTypeOf(member: TSESTree.ClassElement): TSESTree.TypeNode | undefined {
  if (member.type === AST_NODE_TYPES.MethodDefinition) return member.value.returnType?.typeAnnotation;
  if (
    member.type === AST_NODE_TYPES.PropertyDefinition &&
    (member.value?.type === AST_NODE_TYPES.ArrowFunctionExpression ||
      member.value?.type === AST_NODE_TYPES.FunctionExpression)
  ) {
    return member.value.returnType?.typeAnnotation;
  }
  return undefined;
}

export function memberName(member: TSESTree.ClassElement): string | undefined {
  if (
    (member.type === AST_NODE_TYPES.MethodDefinition || member.type === AST_NODE_TYPES.PropertyDefinition) &&
    member.key.type === AST_NODE_TYPES.Identifier
  ) {
    return member.key.name;
  }
  return undefined;
}
