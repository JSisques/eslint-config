import type { Linter } from 'eslint';

import { jsisquesPlugin } from '../rules/index.js';
import type { Severity } from '../types/severity.js';
import { namedExportFiles, portFiles, tokenRequired } from './names.js';
import { type IResolvedDddOptions, integrationEventFiles, layerBases } from './options.js';

/** Kinds whose constructor always takes a props object, from the DDD-9 table. */
const PROPS_DOMAIN_KINDS = ['aggregates', 'events', 'exceptions', 'view-models'];

/** `gql` is an error in every file of `src/` but the ignored ones (DDD-22, CTX-6). */
export function noInlineGraphql(name: string, severity: Severity, ignores: string[]): Linter.Config {
  return {
    name,
    files: ['src/**/*.{ts,tsx,mts,cts,astro}'],
    ignores,
    plugins: { jsisques: jsisquesPlugin },
    rules: { 'jsisques/no-inline-graphql': severity },
  };
}

/** An import that leaves its folder uses the path alias (DDD-32). */
export function noParentImports(name: string, severity: Severity): Linter.Config {
  return {
    name,
    files: ['src/**/*.{ts,tsx,mts,cts,astro}'],
    plugins: { jsisques: jsisquesPlugin },
    rules: { 'jsisques/no-parent-imports': severity },
  };
}

/**
 * With `graphql` in the `api` option, documents only live in `api/graphql/{queries,mutations,fragments}/`
 * (DDD-22). `transport/` is the backend side of a mixed project, where `gql` declares the schema.
 */
function inlineGraphql(options: IResolvedDddOptions, bases: string[]): Linter.Config[] {
  if (!options.api?.includes('graphql')) return [];
  const ignores = bases.flatMap((base) => [
    `${base}/infrastructure/api/graphql/{queries,mutations,fragments}/**`,
    `${base}/transport/**`,
  ]);
  return [noInlineGraphql('@jsisques/ddd/inline-graphql', options.severity, ignores)];
}

/** A library keeps its relative imports: consumers cannot resolve an alias in what it publishes (DDD-32). */
function parentImports(options: IResolvedDddOptions): Linter.Config[] {
  if (options.layout === 'library') return [];
  return [noParentImports('@jsisques/ddd/parent-imports', options.severity)];
}

/** The contract other contexts and applications rely on (DDD-38). */
function integrationEvents(options: IResolvedDddOptions): Linter.Config[] {
  const files = integrationEventFiles(options);
  if (files.length === 0) return [];
  return [
    {
      name: '@jsisques/ddd/integration-events',
      files,
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/integration-event-contract': options.severity },
    },
  ];
}

/**
 * Names that clients (DDD-19) or the database (DDD-41) see. None in a library: the interior of its
 * layers is free (DDD-31).
 */
function publishedNames(options: IResolvedDddOptions, bases: string[]): Linter.Config[] {
  if (options.layout === 'library') return [];
  return [
    {
      name: '@jsisques/ddd/mcp-tools',
      files: bases.map((base) => `${base}/transport/mcp/tools/*/*.tool.ts`),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/mcp-tool-name': options.severity },
    },
    {
      name: '@jsisques/ddd/graphql-inputs',
      files: bases.map((base) => `${base}/transport/graphql/dtos/*-request/*.request.dto.ts`),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/graphql-input-name': options.severity },
    },
    {
      name: '@jsisques/ddd/mikro-orm-entities',
      files: bases.map((base) => `${base}/infrastructure/persistence/mikro-orm/entities/**/*.entity.ts`),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/entity-names': options.severity },
    },
  ];
}

/** The props are the only type of an aggregate file (DDD-37). Not in a library: its interior is free (DDD-31). */
function aggregateProps(options: IResolvedDddOptions, bases: string[]): Linter.Config[] {
  if (options.layout === 'library') return [];
  return [
    {
      name: '@jsisques/ddd/aggregate-props',
      files: bases.map((base) => `${base}/domain/aggregates/**/*.aggregate.ts`),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/aggregate-props-only': options.severity },
    },
  ];
}

/** Exports named after the file that `file-composition` cannot require (DDD-40). */
function exportedNames(options: IResolvedDddOptions, bases: string[]): Linter.Config[] {
  return [
    ...namedExportFiles(bases).map(({ files, option }): Linter.Config => ({
      name: '@jsisques/ddd/named-exports',
      files,
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/named-export': [options.severity, option] },
    })),
    {
      name: '@jsisques/ddd/injection-tokens',
      files: portFiles(bases),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/injection-token': [options.severity, { required: tokenRequired(options) }] },
    },
  ];
}

/** Rules written in this package for decisions no existing rule covers (rules.md, `custom`). */
export function customRules(options: IResolvedDddOptions): Linter.Config[] {
  const bases = layerBases(options);
  const inUseCases = (kind: string, file: string) => bases.map((base) => `${base}/application/${kind}/*/${file}`);
  const propsKindFiles = [
    ...bases.flatMap((base) => PROPS_DOMAIN_KINDS.map((kind) => `${base}/domain/${kind}/**/*.ts`)),
    ...inUseCases('commands', '*.command.ts'),
    ...inUseCases('queries', '*.query.ts'),
  ];

  return [
    {
      name: '@jsisques/ddd/props-constructors',
      files: propsKindFiles,
      // `propsRuleIgnores` (issue #31) exempts deliberate non-props constructors, e.g. base-class kits.
      ignores: ['**/*.spec.ts', ...options.propsRuleIgnores],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/props-constructor': options.severity },
    },
    {
      name: '@jsisques/ddd/value-object-constructors',
      files: bases.map((base) => `${base}/domain/value-objects/**/*.ts`),
      ignores: ['**/*.spec.ts', ...options.propsRuleIgnores],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/value-object-constructor': options.severity },
    },
    {
      name: '@jsisques/ddd/builders-injection',
      files: ['src/**/*.{ts,tsx,mts,cts}'],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/no-injected-builder': options.severity },
    },
    {
      name: '@jsisques/ddd/builders',
      files: ['src/**/domain/builders/**/*.builder.ts'],
      plugins: { jsisques: jsisquesPlugin },
      rules: {
        'jsisques/builder-builds-aggregate': options.severity,
        'jsisques/builder-constructor': options.severity,
      },
    },
    {
      name: '@jsisques/ddd/builder-factories',
      files: bases.map((base) => `${base}/domain/builders/**/*-builder.factory.ts`),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/builder-factory': options.severity },
    },
    {
      name: '@jsisques/ddd/aggregate-construction',
      files: ['src/**/*.{ts,tsx,mts,cts}'],
      ignores: ['src/**/*.builder.{ts,mts,cts}'],
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/aggregate-built-by-builder': options.severity },
    },
    {
      name: '@jsisques/ddd/aggregates',
      files: bases.map((base) => `${base}/domain/aggregates/**/*.aggregate.ts`),
      plugins: { jsisques: jsisquesPlugin },
      rules: {
        'jsisques/no-static-aggregate-methods': options.severity,
        'jsisques/aggregate-type-from-class': [options.severity, { from: 'class' }],
      },
    },
    {
      name: '@jsisques/ddd/events',
      files: bases.map((base) => `${base}/domain/events/**/*.event.ts`),
      plugins: { jsisques: jsisquesPlugin },
      rules: {
        'jsisques/event-data': options.severity,
        'jsisques/event-name': options.severity,
        'jsisques/event-plain-data': options.severity,
        'jsisques/aggregate-type-from-class': [options.severity, { from: 'props' }],
      },
    },
    {
      name: '@jsisques/ddd/value-objects',
      files: bases.map((base) => `${base}/domain/value-objects/**/*.vo.ts`),
      plugins: { jsisques: jsisquesPlugin },
      rules: {
        'jsisques/value-object-brand': options.severity,
        'jsisques/value-object-limits': options.severity,
      },
    },
    {
      name: '@jsisques/ddd/commands',
      files: inUseCases('commands', '*.command.ts'),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/command-value-objects': options.severity },
    },
    {
      name: '@jsisques/ddd/command-inputs',
      files: inUseCases('commands', '*.input.ts'),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/command-input-plain-values': options.severity },
    },
    {
      name: '@jsisques/ddd/command-results',
      files: inUseCases('commands', '*.result.ts'),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/command-result-minimal': options.severity },
    },
    {
      name: '@jsisques/ddd/query-handlers',
      files: inUseCases('queries', '*.handler.ts'),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/query-handler-returns-paginated-result': options.severity },
    },
    {
      name: '@jsisques/ddd/mcp-tools',
      files: bases.map((base) => `${base}/transport/mcp/tools/**/*.tool.ts`),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/mcp-tool-serialize-result': options.severity },
    },
    {
      name: '@jsisques/ddd/transport-mappers',
      files: bases.map((base) => `${base}/transport/*/mappers/**/*.mapper.ts`),
      plugins: { jsisques: jsisquesPlugin },
      rules: { 'jsisques/mapper-writes-each-field': options.severity },
    },
    ...aggregateProps(options, bases),
    ...exportedNames(options, bases),
    ...integrationEvents(options),
    ...publishedNames(options, bases),
    ...inlineGraphql(options, bases),
    ...parentImports(options),
  ];
}
