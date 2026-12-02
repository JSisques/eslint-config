import { createIndependentModules, type IndependentModulesConfig } from 'eslint-plugin-project-structure';

import { readContexts } from '../contexts.js';
import type { IResolvedDddOptions } from '../options.js';
import { readPathAliases } from './aliases.js';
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

/**
 * Only `infrastructure/contexts/{target}/` imports another context, and only from `{target}`:
 * its command and query classes, inputs and results, plus its view models (DDD-25). View models
 * must be type-only, which independent-modules cannot see: `typeOnlyViewModels` covers it.
 */
function adapterModules(context: string, targets: string[]): Module[] {
  const base = `src/contexts/${context}`;
  return targets.map((target) => ({
    name: `Context ${context} adapters to ${target}`,
    pattern: `${base}/infrastructure/contexts/${target}/**`,
    errorMessage: `DDD-25: an adapter to ${target} only imports its commands, queries, inputs, results and view models.`,
    allowImportsFrom: [
      `${base}/domain/**`,
      `${base}/application/**`,
      `${base}/infrastructure/**`,
      'src/shared/{domain,application,infrastructure}/**',
      CORE,
      `src/contexts/${target}/application/{commands,queries}/**/*.{command,query,input,result}.ts`,
      `src/contexts/${target}/domain/view-models/**`,
    ],
  }));
}

/** Import direction between presentation kinds (DDD-30). Nothing imports `screens`. */
const PRESENTATION_IMPORTS: Record<string, string[]> = {
  screens: ['layouts', 'components', 'hooks', 'stores', 'providers'],
  layouts: ['components', 'hooks', 'providers'],
  components: ['components', 'hooks'],
  hooks: ['hooks', 'stores'],
  providers: ['hooks', 'stores'],
  stores: [],
};

/** Only hooks and stores reach `application`: they are the UI/use-case boundary (DDD-29). */
const REACHES_APPLICATION = new Set(['hooks', 'stores']);

function presentationModules(base: string, label: string): Module[] {
  return Object.entries(PRESENTATION_IMPORTS).map(([kind, allowed]) => ({
    name: `${label} presentation ${kind}`,
    pattern: `${base}/presentation/${kind}/**`,
    errorMessage: `DDD-29/DDD-30: presentation ${kind} may only import ${allowed.join(', ') || 'application'}${
      REACHES_APPLICATION.has(kind) ? ', application' : ''
    }, domain and src/core.`,
    allowImportsFrom: [
      ...allowed.flatMap((target) => [`${base}/presentation/${target}/**`, `src/shared/presentation/${target}/**`]),
      ...(REACHES_APPLICATION.has(kind) ? [`${base}/application/**`, 'src/shared/application/**'] : []),
      `${base}/domain/**`,
      'src/shared/domain/**',
      CORE,
    ],
  }));
}

function contextModules(base: string, label: string, options: IResolvedDddOptions): Module[] {
  return [
    ...cqrsModules(base, label),
    ...(options.drivingLayer === 'presentation' ? presentationModules(base, label) : []),
    ...layerModules(base, label, options),
  ];
}

/**
 * Routes are thin: the framework's routing folder only imports presentation screens and layouts,
 * plus its own files (styles, metadata) and packages (NEXT-1, ASTRO-5, DDD-30).
 */
function routesModule(routes: string): Module {
  return {
    name: 'Framework routes',
    // Next.js: every file in app/ (NEXT-1). Astro: only .astro pages; endpoints wait for Q9 (ASTRO-5).
    pattern: routes === 'pages' ? `src/${routes}/**/*.astro` : `src/${routes}/**`,
    errorMessage: `NEXT-1/ASTRO-5: src/${routes} only imports presentation screens and layouts.`,
    allowImportsFrom: [
      `src/${routes}/**`,
      'src/contexts/*/presentation/{screens,layouts}/**',
      'src/shared/presentation/{screens,layouts}/**',
    ],
  };
}

export function independentModules(options: IResolvedDddOptions): IndependentModulesConfig {
  const contexts = readContexts(options.root);
  return createIndependentModules({
    // Anchors every pattern to `root`, whatever the consumer's tsconfig `baseUrl` says.
    pathAliases: { baseUrl: baseUrlFor(options.root), paths: readPathAliases(options.root) },
    modules: [
      // Files directly in `src/` and `src/contexts/` wire the application: no module, so no limits.
      ...contexts.flatMap((context) => [
        compositionRootModule(`src/contexts/${context}`, `Context ${context}`),
        ...adapterModules(
          context,
          contexts.filter((other) => other !== context),
        ),
        ...contextModules(`src/contexts/${context}`, `Context ${context}`, options),
      ]),
      ...contextModules('src/shared', 'Shared kernel', options),
      coreModule,
      ...(options.routes ? [routesModule(options.routes)] : []),
    ],
  });
}
