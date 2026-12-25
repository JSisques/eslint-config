import { basename, dirname, join, relative, resolve, sep } from 'node:path';

import type { Rule } from 'eslint';
import { type FolderStructureConfig, projectStructurePlugin } from 'eslint-plugin-project-structure';

import { pluginProjectRoot } from './imports/plugin-root.js';
import type { FolderRule } from './structure/artifact.js';

const PATCHED = Symbol.for('@jsisques/eslint-config/file-names');

type PatchableRule = Rule.RuleModule & { [PATCHED]?: true };

/** Patches a rule once, on the package's own plugin object, as in `patchIndependentModules`. */
function patchContext(name: string, overrides: (context: Rule.RuleContext) => PropertyDescriptorMap): void {
  const rules = projectStructurePlugin.rules as unknown as Record<string, PatchableRule>;
  const rule = rules[name];
  if (!rule || rule[PATCHED]) return;
  const create = rule.create.bind(rule);
  rule.create = (context) => create(Object.create(context, overrides(context)) as Rule.RuleContext);
  rule[PATCHED] = true;
}

/**
 * `plan-3d.builder.ts` → `plan_3d.builder.ts`. file-composition only drops a hyphen that precedes a
 * letter, so `{FileName}` was `Plan-3d`, but it drops every underscore. `{FILE_NAME}` is the same for both.
 */
function withReadableDigits(filename: string): string {
  return join(dirname(filename), basename(filename).replace(/-(?=\d)/g, '_'));
}

/** Kebab-case with a digit: the only names that the plugin changes when it converts them to kebab-case. */
const FOLDER_WITH_DIGIT = /^(?=.*\d)[a-z\d]+(-[a-z\d]+)*$/;
const FILE_WITH_DIGIT = /^(?=.*\d)[a-z\d]+([-.][a-z\d]+)*$/;

/** Writes a name with digits in place of its reference; any other name is left to the plugin. */
function writeName(text: string, reference: string, name: string | undefined, withDigit: RegExp): string {
  return name && withDigit.test(name) ? text.replaceAll(reference, name) : text;
}

/**
 * The rule with the names of the path that is checked written in it. `path` starts at the
 * root of the structure and `depth` is the position of what the rule matches: a folder, or the file at the end.
 */
function withLiteralNames(rule: FolderRule, path: string[], depth: number): FolderRule {
  if (depth >= path.length) return rule;
  const existence = rule.enforceExistence;
  const [node, withDigit] = rule.children
    ? [path[depth], FOLDER_WITH_DIGIT]
    : [path[depth]?.replace(/\.[^.]*$/, ''), FILE_WITH_DIGIT];
  return {
    ...rule,
    ...(rule.name ? { name: writeName(rule.name, '{folder-name}', path[depth - 1], FOLDER_WITH_DIGIT) } : {}),
    ...(existence
      ? { enforceExistence: [existence].flat().map((name) => writeName(name, '{node-name}', node, withDigit)) }
      : {}),
    ...(rule.children ? { children: rule.children.map((child) => withLiteralNames(child, path, depth + 1)) } : {}),
  };
}

/** folder-structure reads `plan-3d` as `plan-3-d` and asks for files with that other name. */
function literalNames(context: Rule.RuleContext): PropertyDescriptorMap {
  const config = context.options[0] as FolderStructureConfig | undefined;
  if (!Array.isArray(config?.structure)) return {};
  const root = resolve(pluginProjectRoot(), config.projectRoot ?? '.', config.structureRoot ?? '.');
  const path = relative(root, context.filename).split(sep);
  if (!path.slice(0, -1).some((folder) => FOLDER_WITH_DIGIT.test(folder))) return {};
  const structure = config.structure.map((rule) => withLiteralNames(rule, path, 0));
  return { options: { value: [{ ...config, structure }] } };
}

/**
 * The plugin changes a name with digits when it reads it from a file: `plan-3d.builder.ts` had to be
 * `plan-3-d.builder.ts` and to export `Plan-3dBuilder`, which no class can be called.
 */
export function patchFileNames(): void {
  patchContext('file-composition', ({ filename }) => ({ filename: { value: withReadableDigits(filename) } }));
  patchContext('folder-structure', literalNames);
}
