export const DRIVING_LAYERS = ['transport', 'presentation'] as const;

export type DrivingLayer = (typeof DRIVING_LAYERS)[number];

/** Framework routing folder under `src/`: Next.js `app/` (NEXT-1), Astro `pages/` (ASTRO-5). */
export type RoutesFolder = 'app' | 'pages';

export interface IDddOptions {
  /** Driving layer folder name: `transport` in backends, `presentation` in frontends (DDD-22). Required. */
  drivingLayer: DrivingLayer;
  /** Project root that contains `src/`. Defaults to `process.cwd()`. */
  root?: string;
}

/** Set only by framework entry points; not part of the public `ddd()` options. */
export interface IInternalDddOptions extends IDddOptions {
  routes?: RoutesFolder;
}

export interface IResolvedDddOptions {
  drivingLayer: DrivingLayer;
  root: string;
  routes?: RoutesFolder;
}

export function resolveOptions(options: IInternalDddOptions | undefined): IResolvedDddOptions {
  const drivingLayer = options?.drivingLayer;
  if (!DRIVING_LAYERS.includes(drivingLayer as DrivingLayer)) {
    throw new Error(
      `@jsisques/eslint-config/ddd: drivingLayer is required and must be one of ${DRIVING_LAYERS.join(', ')} (received ${String(drivingLayer)}).`,
    );
  }
  return {
    drivingLayer: drivingLayer as DrivingLayer,
    root: options?.root ?? process.cwd(),
    ...(options?.routes ? { routes: options.routes } : {}),
  };
}
