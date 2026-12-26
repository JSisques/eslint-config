import { contexts as astro } from '../../src/astro.js';
import { contexts as nextjs } from '../../src/nextjs.js';
import { contexts as react } from '../../src/react.js';

// folder-structure writes a cache file in the root, which races with the other specs of this fixture.
export const NO_STRUCTURE = { rules: { 'project-structure/folder-structure': 'off' as const } };

export const ENTRY_POINTS = [
  ['react', react],
  ['nextjs', nextjs],
  ['astro', astro],
] as const;
