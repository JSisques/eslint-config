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
    errorMessage:
      layer === 'domain'
        ? 'DDD-14/DDD-24: domain only imports domain (own context or src/shared), never src/core.'
        : `DDD-14: ${layer} may only import ${allowed.join(', ')} (own context or src/shared) and src/core.`,
    allowImportsFrom: [
      ...allowed.flatMap((target) => {
        const own = `${base}/${target}/**`;
        const shared = `src/shared/${target}/**`;
        return own === shared ? [own] : [own, shared];
      }),
      // `domain` never imports `src/core/` (DDD-24); every other layer may.
      ...(layer === 'domain' ? [] : [CORE]),
    ],
  }));
}

const CORE = 'src/core/**';

/** `src/core/` holds technical code and never imports a context (DDD-24). */
const coreModule: Module = {
  name: 'Core',
  pattern: 'src/core/**',
  errorMessage: 'DDD-24: src/core never imports src/contexts.',
  allowImportsFrom: [CORE, 'src/shared/**'],
};

/** Files directly in a context folder wire that context only (DDD-24). */
function compositionRootModule(base: string, label: string): Module {
  return {
    name: `${label} composition root`,
    pattern: `${base}/*`,
    errorMessage: 'DDD-24: a context composition root only imports its own context, src/shared and src/core.',
    allowImportsFrom: [`${base}/**`, 'src/shared/**', CORE],
  };
}

/**
 * Each CQRS side only imports its own repositories, detected by the `-read` / `-write` suffix
 * (DDD-18). The write side never reaches `application/queries/`. These modules go before the
 * generic application module because the first matching module wins.
 */
function cqrsModules(base: string, label: string): Module[] {
  const application = `${base}/application`;
  const sideImports = (forbiddenRepository: string, extraExclusion?: string): (string | string[])[] => [
    [`${base}/domain/**`, `!**/*-${forbiddenRepository}.repository.ts`],
    ['src/shared/domain/**', `!**/*-${forbiddenRepository}.repository.ts`],
    extraExclusion ? [`${application}/**`, extraExclusion] : `${application}/**`,
    'src/shared/application/**',
    CORE,
  ];
  return [
    {
      name: `${label} read side`,
      pattern: [`${application}/queries/**`, `${application}/services/read/**`],
      errorMessage: 'DDD-18: the read side never imports a -write.repository.',
      allowImportsFrom: sideImports('write'),
    },
    {
      name: `${label} write side`,
      pattern: [`${application}/commands/**`, `${application}/services/write/**`],
      errorMessage: 'DDD-18: the write side never imports a -read.repository or application/queries.',
      allowImportsFrom: sideImports('read', `!${application}/queries/**`),
    },
  ];
}

function contextModules(base: string, label: string, options: IResolvedDddOptions): Module[] {
  return [...cqrsModules(base, label), ...layerModules(base, label, options)];
}

export function independentModules(options: IResolvedDddOptions): IndependentModulesConfig {
  const contexts = readContexts(options.root);
  return createIndependentModules({
    // Anchors every pattern to `root`, whatever the consumer's tsconfig `baseUrl` says.
    pathAliases: { baseUrl: baseUrlFor(options.root), paths: {} },
    modules: [
      // Files directly in `src/` and `src/contexts/` wire the application: no module, so no limits.
      ...contexts.flatMap((context) => [
        compositionRootModule(`src/contexts/${context}`, `Context ${context}`),
        ...contextModules(`src/contexts/${context}`, `Context ${context}`, options),
      ]),
      ...contextModules('src/shared', 'Shared kernel', options),
      coreModule,
    ],
  });
}
