import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Only kebab-case folders count: any other folder name stays an error in the generated tree. */
function readFolders(path: string): string[] {
  try {
    return readdirSync(path, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && KEBAB_CASE.test(entry.name))
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    // A folder that does not exist yet is a valid project state; any other read failure must surface.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

/** Context names read from `src/contexts/*` when the config is built (rules.md, spike consequences). */
export function readContexts(root: string): string[] {
  return readFolders(join(root, 'src', 'contexts'));
}

/**
 * Entities of a context or of the shared kernel: its aggregates and, because a context can be
 * read-only, its view models (DDD-19). `base` is relative to `src/`.
 */
export function readEntities(root: string, base: string): string[] {
  const domain = join(root, 'src', base, 'domain');
  const entities = ['aggregates', 'view-models'].flatMap((kind) => readFolders(join(domain, kind)));
  // Longest first: `order-line-add` belongs to `order-line`, not to `order`.
  return [...new Set(entities)].sort((a, b) => b.length - a.length || a.localeCompare(b));
}
