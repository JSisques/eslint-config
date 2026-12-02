import { createIndependentModules, type IndependentModulesConfig } from 'eslint-plugin-project-structure';

import { readContexts } from '../contexts.js';
import type { IResolvedDddOptions } from '../options.js';
import { baseUrlFor } from './plugin-root.js';

type Module = IndependentModulesConfig['modules'][number];

/**
 * Layers a layer may import from inside the same context or `src/shared/`: an onion where
 * dependencies only point inwards and the two outer layers never import each other (DDD-14).
 */
function inwardLayers(drivingLayer: string): Record<string, string[]> {
  return {
    domain: ['domain'],
    application: ['domain', 'application'],
    infrastructure: ['domain', 'application', 'infrastructure'],
    [drivingLayer]: ['domain', 'application', drivingLayer],
  };
}

function layerModules(base: string, label: string, options: IResolvedDddOptions): Module[] {
  return Object.entries(inwardLayers(options.drivingLayer)).map(([layer, allowed]) => ({
    name: `${label} ${layer}`,
    pattern: `${base}/${layer}/**`,
    errorMessage: `DDD-14: ${layer} may only import ${allowed.join(', ')} (own context or src/shared).`,
    allowImportsFrom: allowed.flatMap((target) => {
      const own = `${base}/${target}/**`;
      const shared = `src/shared/${target}/**`;
      return own === shared ? [own] : [own, shared];
    }),
  }));
}

export function independentModules(options: IResolvedDddOptions): IndependentModulesConfig {
  const contexts = readContexts(options.root);
  return createIndependentModules({
    // Anchors every pattern to `root`, whatever the consumer's tsconfig `baseUrl` says.
    pathAliases: { baseUrl: baseUrlFor(options.root), paths: {} },
    modules: [
      ...contexts.flatMap((context) => layerModules(`src/contexts/${context}`, `Context ${context}`, options)),
      ...layerModules('src/shared', 'Shared kernel', options),
    ],
  });
}
