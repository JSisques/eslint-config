import { type ISeverityOptions } from '../types/severity.js';

/** Framework routing folder under `src/`: Next.js `app/` (NEXT-1), Astro `pages/` (ASTRO-5). */
export type RoutesFolder = 'app' | 'pages';

export type IContextsOptions = {
  /** Project root that contains `src/`. Defaults to `process.cwd()`. */
  root?: string;
} & ISeverityOptions;

/** `routes` is set only by the framework entry points; it is not part of the public options. */
export interface IInternalContextsOptions extends IContextsOptions {
  routes?: RoutesFolder;
}
