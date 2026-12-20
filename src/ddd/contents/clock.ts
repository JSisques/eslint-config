import type { Linter } from 'eslint';

import { type IResolvedDddOptions, layerBases } from '../options.js';

/**
 * Domain never reads the clock: the current time is passed in (DDD-11). `new Date(value)` parses a
 * value and stays allowed.
 */
export function noClockInDomain(options: IResolvedDddOptions): Linter.Config {
  return {
    name: '@jsisques/ddd/no-clock-in-domain',
    files: layerBases(options).map((base) => `${base}/domain/**/*.{ts,tsx,mts,cts}`),
    rules: {
      'no-restricted-syntax': [
        options.severity,
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: 'DDD-11: domain never reads the clock; pass the current time in (for example `needsWatering(now)`).',
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'DDD-11: domain never reads the clock; pass the current time in (for example `needsWatering(now)`).',
        },
      ],
    },
  };
}
