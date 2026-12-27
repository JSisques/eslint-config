import type { Linter } from 'eslint';

import { ddd as coreDdd } from '../ddd/index.js';
import type { IDddOptions } from '../ddd/options.js';
import { jsisquesPlugin } from '../rules/index.js';
import { type ISeverityOptions, resolveSeverity } from '../types/severity.js';
import { base } from './base.js';

const inUseCases = (kind: string, file: string) => [
  `src/contexts/*/application/${kind}/*/${file}`,
  `src/shared/application/${kind}/*/${file}`,
];

const REST_CONTROLLERS = [
  'src/contexts/*/transport/rest/controllers/**/*.controller.ts',
  'src/shared/transport/rest/controllers/**/*.controller.ts',
];

const DOMAIN_FILES = ['src/contexts/*/domain/**/*.{ts,tsx,mts,cts}', 'src/shared/domain/**/*.{ts,tsx,mts,cts}'];

const WRITE_SIDE_FILES = [
  'src/contexts/*/application/commands/**/*.{ts,mts,cts}',
  'src/contexts/*/application/services/write/**/*.{ts,mts,cts}',
  'src/shared/application/commands/**/*.{ts,mts,cts}',
  'src/shared/application/services/write/**/*.{ts,mts,cts}',
];

/** What a handler injects to dispatch queries, by package. */
const QUERY_BUSES = { '@nestjs/cqrs': 'QueryBus', '@jsisques/nestjs-kit/cqrs': 'QUERY_BUS' };

/**
 * NestJS entry point (D3): base plus the rules that only exist because of NestJS (DDD-0). It does
 * not include `ddd`; compose it with the preconfigured `ddd()` export. Our own rules ship with the
 * `severity` option (default `error`).
 */
export const nestjs = (options: ISeverityOptions = {}): Linter.Config[] => {
  const severity = resolveSeverity(options);
  return [
    ...base(options),
    {
      name: '@jsisques/nestjs/command-handlers',
      files: inUseCases('commands', '*.handler.ts'),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/cqrs-handler-wiring': [severity, { kind: 'command' }] },
    },
    {
      name: '@jsisques/nestjs/query-handlers',
      files: inUseCases('queries', '*.handler.ts'),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/cqrs-handler-wiring': [severity, { kind: 'query' }] },
    },
    {
      name: '@jsisques/nestjs/rest-controllers',
      files: REST_CONTROLLERS,
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/transport-response-dto': severity },
    },
    {
      name: '@jsisques/nestjs/modules',
      files: ['src/**/*.module.ts'],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/module-constants': severity },
    },
    {
      // Also keeps `@Injectable()` off builders and their factories, which live in domain.
      name: '@jsisques/nestjs/framework-free-domain',
      files: DOMAIN_FILES,
      rules: {
        'no-restricted-imports': [
          severity,
          { patterns: [{ group: ['@nestjs/*'], message: 'NEST-2: domain never imports @nestjs/*.' }] },
        ],
      },
    },
    {
      name: '@jsisques/nestjs/write-side-without-query-bus',
      files: WRITE_SIDE_FILES,
      rules: {
        'no-restricted-imports': [
          severity,
          {
            paths: Object.entries(QUERY_BUSES).map(([name, bus]) => ({
              name,
              importNames: [bus],
              message: 'DDD-18: the write side never dispatches queries; check data through services/write/assert-*.',
            })),
          },
        ],
      },
    },
  ];
};

/** `ddd` preconfigured for NestJS backends: the driving layer is `transport`, so `api` does not apply (DDD-22). */
export const ddd = (options: Omit<IDddOptions, 'drivingLayer' | 'api'> = {}): Linter.Config[] =>
  coreDdd({ ...options, drivingLayer: 'transport' });
