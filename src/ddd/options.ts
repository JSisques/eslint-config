import { type ISeverityOptions, type Severity, resolveSeverity } from '../types/severity.js';

export const DRIVING_LAYERS = ['transport', 'presentation'] as const;

export type DrivingLayer = (typeof DRIVING_LAYERS)[number];

/** Protocols a frontend uses to reach its own backend: `infrastructure/api/{protocol}/` (DDD-22). */
export const API_PROTOCOLS = ['graphql', 'rest', 'grpc-web', 'websocket', 'trpc'] as const;

export type ApiProtocol = (typeof API_PROTOCOLS)[number];

export const LAYOUTS = ['application', 'library'] as const;

/**
 * Where the layers live. `application`: in each `src/contexts/{context}/` and in `src/shared/`, next
 * to `src/core/`. `library`: directly in `src/`, for packages that ship layered building blocks.
 */
export type Layout = (typeof LAYOUTS)[number];

export type IDddOptions = {
  /**
   * Driving layer folder name: `transport` in backends. `presentation` only with `layout: 'library'`
   * (DDD-31): a frontend application uses `contexts()`. Pass both when a library provides building
   * blocks for both sides. Required.
   */
  drivingLayer: DrivingLayer | readonly DrivingLayer[];
  /** Where the layers live. Defaults to `application`. */
  layout?: Layout;
  /** Project root that contains `src/`. Defaults to `process.cwd()`. */
  root?: string;
  /**
   * Flat-config globs (relative to `root`) exempt from DDD-8 (`props-constructor` and
   * `value-object-constructor`), for deliberate exceptions in base-class kits (issue #31). Merged
   * into the `ignores` of the `@jsisques/ddd/props-constructors` and
   * `@jsisques/ddd/value-object-constructors` entries only; no other rule entry is affected. Defaults to
   * `[]`. A single string or a non-empty array of non-empty strings.
   */
  propsRuleIgnores?: string | readonly string[];
  /**
   * Only with `presentation`: protocols the library uses to reach its own backend (DDD-22). `graphql`
   * and `rest` turn on the rules of their files. When omitted, those rules stay off.
   */
  api?: readonly ApiProtocol[];
} & ISeverityOptions;

export interface IResolvedDddOptions {
  /** Configured driving layers, unique and in the given order. */
  drivingLayers: DrivingLayer[];
  layout: Layout;
  root: string;
  /** Resolved severity of our own rules (`error` by default). */
  severity: Severity;
  /** Extra DDD-8 ignores (issue #31): normalized to an array, `[]` by default. */
  propsRuleIgnores: readonly string[];
  /** Declared API protocols; `undefined` when the project does not declare them (DDD-22). */
  api?: readonly ApiProtocol[];
}

function resolveDrivingLayers(drivingLayer: unknown): DrivingLayer[] {
  const layers: unknown[] = Array.isArray(drivingLayer) ? drivingLayer : [drivingLayer];
  const valid =
    layers.length > 0 &&
    new Set(layers).size === layers.length &&
    layers.every((layer) => DRIVING_LAYERS.includes(layer as DrivingLayer));
  if (!valid) {
    throw new Error(
      `@jsisques/eslint-config/ddd: drivingLayer is required and must be one of ${DRIVING_LAYERS.join(', ')}, or a non-empty array of them without repeats (received ${JSON.stringify(drivingLayer)}).`,
    );
  }
  return layers as DrivingLayer[];
}

function resolvePropsRuleIgnores(propsRuleIgnores: unknown): readonly string[] {
  if (propsRuleIgnores === undefined) return [];
  const globs: unknown[] = Array.isArray(propsRuleIgnores) ? propsRuleIgnores : [propsRuleIgnores];
  const valid = globs.length > 0 && globs.every((glob) => typeof glob === 'string' && glob.length > 0);
  if (!valid) {
    throw new Error(
      `@jsisques/eslint-config/ddd: propsRuleIgnores must be a non-empty string or a non-empty array of non-empty strings (received ${JSON.stringify(propsRuleIgnores)}).`,
    );
  }
  return globs as string[];
}

function resolveApi(api: unknown, drivingLayers: DrivingLayer[]): readonly ApiProtocol[] | undefined {
  if (api === undefined) return undefined;
  const valid =
    Array.isArray(api) &&
    api.length > 0 &&
    new Set(api).size === api.length &&
    api.every((protocol) => API_PROTOCOLS.includes(protocol as ApiProtocol));
  if (!valid) {
    throw new Error(
      `@jsisques/eslint-config/ddd: api must be a non-empty array of ${API_PROTOCOLS.join(', ')} without repeats (received ${JSON.stringify(api)}).`,
    );
  }
  if (!drivingLayers.includes('presentation')) {
    throw new Error(
      '@jsisques/eslint-config/ddd: api needs drivingLayer presentation; backends expose their protocols in transport/.',
    );
  }
  return api as ApiProtocol[];
}

export function resolveOptions(options: IDddOptions | undefined): IResolvedDddOptions {
  const layout = options?.layout ?? 'application';
  if (!LAYOUTS.includes(layout)) {
    throw new Error(
      `@jsisques/eslint-config/ddd: layout must be one of ${LAYOUTS.join(', ')} (received ${JSON.stringify(layout)}).`,
    );
  }
  const drivingLayers = resolveDrivingLayers(options?.drivingLayer);
  if (layout !== 'library' && drivingLayers.includes('presentation')) {
    throw new Error(
      '@jsisques/eslint-config/ddd: drivingLayer presentation only works with layout library (DDD-31); a frontend application uses contexts() from the react, nextjs or astro entry point (docs/contexts.md).',
    );
  }
  const api = resolveApi(options?.api, drivingLayers);
  return {
    drivingLayers,
    layout,
    root: options?.root ?? process.cwd(),
    severity: resolveSeverity(options),
    propsRuleIgnores: resolvePropsRuleIgnores(options?.propsRuleIgnores),
    ...(api ? { api } : {}),
  };
}

/**
 * Folders that each hold the four layers (DDD-24): every context and the shared kernel in an
 * application, `src/` itself in a library.
 */
export function layerBases(options: Pick<IResolvedDddOptions, 'layout'>): string[] {
  return options.layout === 'library' ? ['src'] : ['src/contexts/*', 'src/shared'];
}

/**
 * Integration event contracts (DDD-38), in contexts and in the shared kernel. None in a library: the
 * interior of its layers is free (DDD-31).
 */
export function integrationEventFiles(options: Pick<IResolvedDddOptions, 'layout'>): string[] {
  if (options.layout === 'library') return [];
  return layerBases(options).map((base) => `${base}/application/integration-events/*/*.integration-event.ts`);
}
