import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Context names read from `src/contexts/*` when the config is built (rules.md, spike consequences).
 * Only kebab-case folders count: any other folder name stays an error in the generated tree.
 */
export function readContexts(root: string): string[] {
  try {
    return readdirSync(join(root, 'src', 'contexts'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && KEBAB_CASE.test(entry.name))
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    // No `src/contexts/` yet is a valid project state; any other read failure must surface.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}
