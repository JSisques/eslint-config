import { basename, relative, resolve, sep } from 'node:path';

import type { Rule } from 'eslint';
import { type FileCompositionConfig, type FolderStructureConfig, projectStructurePlugin } from 'eslint-plugin-project-structure';

import { pascalCase } from '../rules/file-name.js';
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

/** Kebab-case with a digit: the only names that the plugin changes when it converts them to kebab-case. */
const KEBAB_WITH_DIGIT = /^(?=.*\d)[a-z\d]+(-[a-z\d]+)*$/;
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
    ? [path[depth], KEBAB_WITH_DIGIT]
    : [path[depth]?.replace(/\.[^.]*$/, ''), FILE_WITH_DIGIT];
  return {
    ...rule,
    ...(rule.name ? { name: writeName(rule.name, '{folder-name}', path[depth - 1], KEBAB_WITH_DIGIT) } : {}),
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
  if (!path.slice(0, -1).some((folder) => KEBAB_WITH_DIGIT.test(folder))) return {};
  const structure = config.structure.map((rule) => withLiteralNames(rule, path, 0));
  return { options: { value: [{ ...config, structure }] } };
}

type NameRule = NonNullable<FileCompositionConfig['filesRules'][number]['rules']>[number];

/** The rule with the name of the file written in its formats: `{FileName}Builder` → `Plan3dBuilder`. */
function withFileName(rule: NameRule, file: string): NameRule {
  const name = [rule.filenamePartsToRemove ?? []].flat().reduce((rest, part) => rest.replaceAll(part, ''), file);
  if (!rule.format || !KEBAB_WITH_DIGIT.test(name)) return rule;
  const words = name.split('-');
  const pascal = pascalCase(words);
  const format = [rule.format].flat().map((text) =>
    text
      .replaceAll('{FileName}', pascal)
      .replaceAll('{fileName}', pascal.charAt(0).toLowerCase() + pascal.slice(1))
      .replaceAll('{FILE_NAME}', words.join('_').toUpperCase()),
  );
  return { ...rule, format };
}

/** file-composition reads `plan-3d` as `Plan-3d` in PascalCase and as `PLAN_3_D` in SNAKE_CASE. */
function literalFormats(context: Rule.RuleContext): PropertyDescriptorMap {
  const config = context.options[0] as FileCompositionConfig | undefined;
  const file = basename(context.filename).replace(/\.[^.]*$/, '');
  if (!/\d/.test(file) || !config?.filesRules) return {};
  const filesRules = config.filesRules.map((files) => ({
    ...files,
    ...(files.rules ? { rules: files.rules.map((rule) => withFileName(rule, file)) } : {}),
  }));
  return { options: { value: [{ ...config, filesRules }] } };
}

/**
 * The plugin changes a name with digits when it reads it from a file: `plan-3d.builder.ts` had to be
 * `plan-3-d.builder.ts` and to export `Plan-3dBuilder`, which no class can be called.
 */
export function patchFileNames(): void {
  patchContext('file-composition', literalFormats);
  patchContext('folder-structure', literalNames);
}
