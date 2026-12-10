import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import type { Rule } from 'eslint';
import { projectStructurePlugin } from 'eslint-plugin-project-structure';

/** Source extensions TypeScript maps each emitted extension back to (NodeNext, Node16). */
const SOURCE_EXTENSIONS: Record<string, string[]> = {
  '.js': ['.ts', '.tsx'],
  '.jsx': ['.tsx'],
  '.mjs': ['.mts'],
  '.cjs': ['.cts'],
};

const EMITTED = /\.(?:js|jsx|mjs|cjs)$/;

/**
 * A relative specifier with an emitted extension (`./a.js`) that has no file on disk, rewritten to
 * the source file next to it (`./a.ts`). Anything else comes back unchanged.
 */
export function toSourceSpecifier(specifier: string, filename: string): string {
  const emitted = EMITTED.exec(specifier)?.[0];
  if (!specifier.startsWith('.') || !emitted) return specifier;
  const directory = dirname(filename);
  if (existsSync(resolve(directory, specifier))) return specifier;
  const stem = specifier.slice(0, -emitted.length);
  const source = SOURCE_EXTENSIONS[emitted]?.find((extension) => existsSync(resolve(directory, stem + extension)));
  return source ? stem + source : specifier;
}

interface ILiteral {
  type: string;
  value?: unknown;
}

type SourceNode = Rule.Node & { source?: ILiteral | null; arguments?: ILiteral[] };

/** The literal with its specifier rewritten; the same literal when nothing changes. */
function rewriteLiteral(literal: ILiteral, filename: string): ILiteral {
  if (typeof literal.value !== 'string') return literal;
  const rewritten = toSourceSpecifier(literal.value, filename);
  return rewritten === literal.value ? literal : { ...literal, value: rewritten };
}

/** A shallow copy of the node with its specifier rewritten (keeps `loc` and `range` for reports). */
function withSourceSpecifier(node: SourceNode, filename: string): SourceNode {
  if (node.source) {
    const source = rewriteLiteral(node.source, filename);
    return source === node.source ? node : ({ ...node, source } as SourceNode);
  }
  // `require('./a.js')`, `jest.mock('./a.js')`: the specifier is the first argument.
  const [first, ...rest] = node.arguments ?? [];
  if (!first) return node;
  const argument = rewriteLiteral(first, filename);
  return argument === first ? node : ({ ...node, arguments: [argument, ...rest] } as SourceNode);
}

const SOURCE_VISITORS = new Set([
  'ImportDeclaration',
  'ImportExpression',
  'ExportAllDeclaration',
  'ExportNamedDeclaration',
  'CallExpression',
]);

const PATCHED = Symbol.for('@jsisques/eslint-config/node-next');

type PatchableRule = Rule.RuleModule & { [PATCHED]?: true };

/**
 * Teaches independent-modules NodeNext specifiers: the plugin checks that `./a.js` exists on disk
 * and does not map it to `./a.ts`, so every such import was "Cannot find module" (#23). The rule
 * is patched on the package's own plugin object, so a config that also registers
 * `projectStructurePlugin` keeps the same plugin and ESLint never sees a redefinition.
 */
export function patchIndependentModules(): void {
  const rules = projectStructurePlugin.rules as unknown as Record<string, PatchableRule>;
  const rule = rules['independent-modules'];
  if (!rule || rule[PATCHED]) return;
  const create = rule.create.bind(rule);
  rule.create = (context) => {
    const visitors = create(context) as Record<string, (node: SourceNode) => void>;
    return Object.fromEntries(
      Object.entries(visitors).map(([selector, visit]) => [
        selector,
        SOURCE_VISITORS.has(selector) ? (node: SourceNode) => visit(withSourceSpecifier(node, context.filename)) : visit,
      ]),
    ) as Rule.RuleListener;
  };
  rule[PATCHED] = true;
}
