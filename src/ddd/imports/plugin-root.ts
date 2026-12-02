import { createRequire } from 'node:module';
import { dirname, relative, resolve, sep } from 'node:path';

/**
 * eslint-plugin-project-structure resolves paths from the folder that contains the first
 * `node_modules` in its own install path, not from ESLint's cwd (getProjectRoot in its dist).
 */
export function pluginProjectRoot(): string {
  const entry = createRequire(import.meta.url).resolve('eslint-plugin-project-structure');
  const parts = dirname(entry).split(sep);
  const index = parts.indexOf('node_modules');
  return index === -1 ? process.cwd() : parts.slice(0, index).join(sep);
}

/**
 * `baseUrl` that points the plugin at `root`. It must be relative: the plugin joins (not resolves)
 * it with its own root when checking that an import exists.
 */
export function baseUrlFor(root: string): string {
  return relative(pluginProjectRoot(), resolve(root)).split(sep).join('/') || '.';
}
