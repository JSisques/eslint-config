import type { Linter } from 'eslint';

const DOMAIN_FILES = ['src/contexts/*/domain/**/*.{ts,tsx,mts,cts}', 'src/shared/domain/**/*.{ts,tsx,mts,cts}'];

/**
 * Domain never reads the clock: the current time is passed in (DDD-11). `new Date(value)` parses a
 * value and stays allowed.
 */
export const noClockInDomain: Linter.Config = {
  name: '@jsisques/ddd/no-clock-in-domain',
  files: DOMAIN_FILES,
  rules: {
    'no-restricted-syntax': [
      'warn',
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
