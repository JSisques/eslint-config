import { existsSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

import ts from 'typescript';

/**
 * Path aliases from the project's `tsconfig.json`, rewritten relative to `root`. The factory passes
 * its own `pathAliases` to independent-modules (to anchor patterns to `root`), which turns off the
 * plugin's tsconfig detection, so aliases such as `@/contexts/...` must be carried over here.
 */
export function readPathAliases(root: string): Record<string, string[]> {
  const configPath = join(root, 'tsconfig.json');
  if (!existsSync(configPath)) return {};

  const { config, error } = ts.readConfigFile(configPath, ts.sys.readFile);
  if (error) return {};
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, root, undefined, configPath);
  const paths = options.paths ?? {};
  // `pathsBasePath` is set when `paths` come without `baseUrl` (TypeScript 4.1+).
  const base = options.baseUrl ?? (options['pathsBasePath'] as string | undefined) ?? root;

  return Object.fromEntries(
    Object.entries(paths).map(([alias, targets]) => [
      alias,
      targets.map((target) => relative(root, resolve(base, target)).split(sep).join('/')),
    ]),
  );
}
