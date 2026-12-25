import { resolve } from 'node:path';

import { createIndependentModules, type IndependentModulesConfig } from 'eslint-plugin-project-structure';

import { readContexts } from '../contexts.js';
import { MESSAGING } from '../lists.js';
import { type DrivingLayer, type IResolvedDddOptions, layerBases } from '../options.js';
import { readPathAliases } from './aliases.js';
import { baseUrlFor } from './plugin-root.js';

type Module = IndependentModulesConfig['modules'][number];

const CORE = 'src/core/**';

/**
 * What every layer folder may also import besides its own layers. An application has the shared
 * kernel and `src/core/` (DDD-24); a library has neither, because its layers already sit in `src/`.
 */
interface IKernel {
  shared?: string;
  core?: string;
}

const kernelFor = (options: IResolvedDddOptions): IKernel =>
  options.layout === 'library' ? {} : { shared: 'src/shared', core: CORE };

/**
 * Layers a layer may import from inside the same context or `src/shared/`: an onion where
 * dependencies only point inwards and the outer layers never import each other (DDD-14).
 */
function inwardLayers(drivingLayers: DrivingLayer[]): Record<string, string[]> {
  return {
    domain: ['domain'],
    application: ['domain', 'application'],
    infrastructure: ['domain', 'application', 'infrastructure'],
    ...Object.fromEntries(drivingLayers.map((layer) => [layer, ['domain', 'application', layer]])),
  };
}

function layerMessage(layer: string, allowed: string[], kernel: IKernel): string {
  if (!kernel.shared) return `DDD-14: ${layer} may only import ${allowed.join(', ')}.`;
  return layer === 'domain'
    ? 'DDD-14/DDD-24: domain only imports domain (own context or src/shared), never src/core.'
    : `DDD-14: ${layer} may only import ${allowed.join(', ')} (own context or src/shared) and src/core.`;
}

function layerModules(base: string, label: string, options: IResolvedDddOptions): Module[] {
  const kernel = kernelFor(options);
  return Object.entries(inwardLayers(options.drivingLayers)).map(([layer, allowed]) => ({
    name: `${label} ${layer}`,
    pattern: `${base}/${layer}/**`,
    errorMessage: layerMessage(layer, allowed, kernel),
    allowImportsFrom: [
      ...allowed.flatMap((target) => {
        const own = `${base}/${target}/**`;
        const shared = kernel.shared && `${kernel.shared}/${target}/**`;
        return !shared || own === shared ? [own] : [own, shared];
      }),
      // `domain` never imports `src/core/` (DDD-24); every other layer may.
      ...(layer !== 'domain' && kernel.core ? [kernel.core] : []),
    ],
  }));
}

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

/** The pattern itself plus its shared-kernel twin, when there is one and it differs. */
const withShared = (base: string, path: string, kernel: IKernel): string[] =>
  kernel.shared && kernel.shared !== base ? [`${base}/${path}`, `${kernel.shared}/${path}`] : [`${base}/${path}`];

/**
 * Each CQRS side only imports its own repositories, detected by the `-read` / `-write` suffix
 * (DDD-18). The write side never reaches `application/queries/`. These modules go before the
 * generic application module because the first matching module wins.
 */
function cqrsModules(base: string, label: string, kernel: IKernel): Module[] {
  const application = `${base}/application`;
  const sideImports = (forbiddenRepository: string, extraExclusion?: string): (string | string[])[] => [
    ...withShared(base, 'domain/**', kernel).map((domain) => [domain, `!**/*-${forbiddenRepository}.repository.ts`]),
    extraExclusion ? [`${application}/**`, extraExclusion] : `${application}/**`,
    ...(kernel.shared ? [`${kernel.shared}/application/**`] : []),
    ...(kernel.core ? [kernel.core] : []),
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

/** A contract imports nothing of the application, so a change in the model never changes it (DDD-38). */
const contractModule = (base: string, label: string): Module => ({
  name: `${label} integration events`,
  pattern: `${base}/application/integration-events/**`,
  errorMessage: 'DDD-38: an integration event contract only imports packages, never the application it belongs to.',
  allowImportsFrom: [],
});

/**
 * The consumers of a context also import the contracts of the others, their public part (DDD-25,
 * DDD-38). Not those of `src/shared/`, which never imports a context (DDD-24).
 */
function consumerModules(context: string, options: IResolvedDddOptions): Module[] {
  if (!options.drivingLayers.includes('transport')) return [];
  const base = `src/contexts/${context}`;
  return [
    {
      name: `Context ${context} consumers`,
      pattern: MESSAGING.map((technology) => `${base}/transport/${technology}/consumers/**`),
      errorMessage:
        'DDD-14/DDD-25: a consumer may only import domain, application, transport (own context or src/shared), src/core and the integration events of other contexts.',
      allowImportsFrom: [
        ...['domain', 'application', 'transport'].flatMap((layer) => [`${base}/${layer}/**`, `src/shared/${layer}/**`]),
        CORE,
        'src/contexts/*/application/integration-events/**',
      ],
    },
  ];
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

/**
 * Specs and stories have the limits of their kind, plus the main file of their own folder: they are
 * required next to it and exist to use it (DDD-30, REACT-2). Their module goes before the one of the
 * kind because the first matching module wins.
 */
function presentationModules(base: string, label: string, kernel: IKernel): Module[] {
  return Object.entries(PRESENTATION_IMPORTS).flatMap(([kind, allowed]) => {
    const files = `${base}/presentation/${kind}/**`;
    const message = `DDD-29/DDD-30: presentation ${kind} may only import ${allowed.join(', ') || 'application'}${
      REACHES_APPLICATION.has(kind) ? ', application' : ''
    }, domain${kernel.core ? ' and src/core' : ''}`;
    const allowImportsFrom = [
      ...allowed.flatMap((target) => withShared(base, `presentation/${target}/**`, kernel)),
      ...(REACHES_APPLICATION.has(kind) ? withShared(base, 'application/**', kernel) : []),
      ...withShared(base, 'domain/**', kernel),
      ...(kernel.core ? [kernel.core] : []),
    ];
    return [
      {
        name: `${label} presentation ${kind} specs and stories`,
        pattern: `${files}/*.{spec,stories}.{ts,tsx}`,
        errorMessage: `${message}; a spec or a story also imports the main file of its own folder.`,
        // The suffix of a main file is its kind in singular (DDD-28).
        allowImportsFrom: [`{dirname}/*.${kind.slice(0, -1)}.{ts,tsx,astro}`, ...allowImportsFrom],
      },
      { name: `${label} presentation ${kind}`, pattern: files, errorMessage: `${message}.`, allowImportsFrom },
    ];
  });
}

function contextModules(base: string, label: string, options: IResolvedDddOptions): Module[] {
  const kernel = kernelFor(options);
  return [
    ...cqrsModules(base, label, kernel),
    ...(options.drivingLayers.includes('presentation') ? presentationModules(base, label, kernel) : []),
    ...layerModules(base, label, options),
  ];
}

/**
 * Routes are thin: the framework's routing folder only imports presentation screens and layouts,
 * plus its own files (styles, metadata) and packages (NEXT-1, ASTRO-5, DDD-30).
 */
function routesModule(routes: string, options: IResolvedDddOptions): Module {
  return {
    name: 'Framework routes',
    // Next.js: every file in app/ (NEXT-1). Astro: only .astro pages; endpoints wait for Q9 (ASTRO-5).
    pattern: routes === 'pages' ? `src/${routes}/**/*.astro` : `src/${routes}/**`,
    errorMessage: `NEXT-1/ASTRO-5: src/${routes} only imports presentation screens and layouts.`,
    allowImportsFrom: [
      `src/${routes}/**`,
      ...layerBases(options).map((base) => `${base}/presentation/{screens,layouts}/**`),
    ],
  };
}

/** Files directly in `src/` and `src/contexts/` wire the application: no module, so no limits. */
function applicationModules(options: IResolvedDddOptions): Module[] {
  const contexts = readContexts(options.root);
  return [
    ...contexts.flatMap((context) => [
      compositionRootModule(`src/contexts/${context}`, `Context ${context}`),
      ...adapterModules(
        context,
        contexts.filter((other) => other !== context),
      ),
      contractModule(`src/contexts/${context}`, `Context ${context}`),
      ...consumerModules(context, options),
      ...contextModules(`src/contexts/${context}`, `Context ${context}`, options),
    ]),
    contractModule('src/shared', 'Shared kernel'),
    ...contextModules('src/shared', 'Shared kernel', options),
    coreModule,
  ];
}

export function independentModules(options: IResolvedDddOptions): IndependentModulesConfig {
  return createIndependentModules({
    // Also look for packages in the app's own `node_modules`: pnpm does not hoist them to the
    // workspace root. Absolute, because the plugin resolves it from its own root, not from the cwd.
    packageRoot: resolve(options.root),
    // Anchors every pattern to `root`, whatever the consumer's tsconfig `baseUrl` says.
    pathAliases: { baseUrl: baseUrlFor(options.root), paths: readPathAliases(options.root) },
    modules: [
      // In a library, files directly in `src/` (such as `index.ts`) are its public surface: no limits.
      ...(options.layout === 'library' ? contextModules('src', 'Library', options) : applicationModules(options)),
      ...(options.routes ? [routesModule(options.routes, options)] : []),
    ],
  });
}
