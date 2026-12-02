export const DRIVING_LAYERS = ['transport', 'presentation'] as const;

export type DrivingLayer = (typeof DRIVING_LAYERS)[number];

export interface IDddOptions {
  /** Driving layer folder name: `transport` in backends, `presentation` in frontends (DDD-22). Required. */
  drivingLayer: DrivingLayer;
  /** Project root that contains `src/`. Defaults to `process.cwd()`. */
  root?: string;
}

export interface IResolvedDddOptions {
  drivingLayer: DrivingLayer;
  root: string;
}

export function resolveOptions(options: IDddOptions | undefined): IResolvedDddOptions {
  const drivingLayer = options?.drivingLayer;
  if (!DRIVING_LAYERS.includes(drivingLayer as DrivingLayer)) {
    throw new Error(
      `@jsisques/eslint-config/ddd: drivingLayer is required and must be one of ${DRIVING_LAYERS.join(', ')} (received ${String(drivingLayer)}).`,
    );
  }
  return { drivingLayer: drivingLayer as DrivingLayer, root: options?.root ?? process.cwd() };
}
