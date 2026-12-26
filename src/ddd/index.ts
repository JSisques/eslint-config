import type { Linter } from 'eslint';

import { type IDddOptions, resolveOptions } from './options.js';
import { structureBlocks } from './blocks.js';
import { noClockInDomain } from './contents/clock.js';
import { fileComposition } from './contents/index.js';
import { customRules } from './custom-rules.js';
import { independentModules } from './imports/index.js';
import { typeOnlyViewModels } from './imports/type-only.js';
import { folderStructure } from './structure/index.js';

export type { ApiProtocol, DrivingLayer, IDddOptions, Layout } from './options.js';

/**
 * DDD conventions (docs/ddd.md). Independent of base (D3): compose it with a framework entry point.
 * Reads `src/contexts/*` when the config is built, so context names are data, not hard-coded.
 */
export function ddd(options: IDddOptions): Linter.Config[] {
  const resolved = resolveOptions(options);
  return [
    ...structureBlocks(
      '@jsisques/ddd',
      resolved.severity,
      () => ({
        folderStructure: folderStructure(resolved),
        independentModules: independentModules(resolved),
        fileComposition: fileComposition(resolved),
      }),
      // A single driving layer stays a string, so existing readers of the setting keep working.
      {
        jsisques: {
          drivingLayer: resolved.drivingLayers.length === 1 ? resolved.drivingLayers[0] : resolved.drivingLayers,
        },
      },
    ),
    ...typeOnlyViewModels(resolved),
    noClockInDomain(resolved),
    ...customRules(resolved),
  ];
}
