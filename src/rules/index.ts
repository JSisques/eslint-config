import type { ESLint } from 'eslint';

import { aggregateBuiltByBuilder } from './aggregate-built-by-builder.js';
import { aggregatePropsOnly } from './aggregate-props-only.js';
import { aggregateTypeFromClass } from './aggregate-type-from-class.js';
import { builderBuildsAggregate } from './builder-builds-aggregate.js';
import { builderConstructor } from './builder-constructor.js';
import { builderFactory } from './builder-factory.js';
import { commandInputPlainValues } from './command-input-plain-values.js';
import { commandResultMinimal } from './command-result-minimal.js';
import { commandValueObjects } from './command-value-objects.js';
import { cqrsHandlerWiring } from './cqrs-handler-wiring.js';
import { entityNames } from './entity-names.js';
import { eventData } from './event-data.js';
import { eventName } from './event-name.js';
import { eventPlainData } from './event-plain-data.js';
import { graphqlInputName } from './graphql-input-name.js';
import { injectionToken } from './injection-token.js';
import { integrationEventContract } from './integration-event-contract.js';
import { mapperWritesEachField } from './mapper-writes-each-field.js';
import { mcpToolName } from './mcp-tool-name.js';
import { mcpToolSerializeResult } from './mcp-tool-serialize-result.js';
import { moduleConstants } from './module-constants.js';
import { namedExport } from './named-export.js';
import { noInjectedBuilder } from './no-injected-builder.js';
import { noInlineGraphql } from './no-inline-graphql.js';
import { noParentImports } from './no-parent-imports.js';
import { noStaticAggregateMethods } from './no-static-aggregate-methods.js';
import { propsConstructor } from './props-constructor.js';
import { queryHandlerReturnsPaginatedResult } from './query-handler-returns-paginated-result.js';
import { transportResponseDto } from './transport-response-dto.js';
import { valueObjectBrand } from './value-object-brand.js';
import { valueObjectConstructor } from './value-object-constructor.js';
import { valueObjectLimits } from './value-object-limits.js';

/** Custom rules of this package, registered under the `jsisques/` prefix. One shared object. */
export const jsisquesPlugin: ESLint.Plugin = {
  meta: { name: '@jsisques/eslint-plugin' },
  rules: {
    'aggregate-built-by-builder': aggregateBuiltByBuilder,
    'aggregate-props-only': aggregatePropsOnly,
    'aggregate-type-from-class': aggregateTypeFromClass,
    'builder-builds-aggregate': builderBuildsAggregate,
    'builder-constructor': builderConstructor,
    'builder-factory': builderFactory,
    'command-input-plain-values': commandInputPlainValues,
    'command-result-minimal': commandResultMinimal,
    'command-value-objects': commandValueObjects,
    'cqrs-handler-wiring': cqrsHandlerWiring,
    'entity-names': entityNames,
    'event-data': eventData,
    'event-name': eventName,
    'event-plain-data': eventPlainData,
    'graphql-input-name': graphqlInputName,
    'injection-token': injectionToken,
    'integration-event-contract': integrationEventContract,
    'mapper-writes-each-field': mapperWritesEachField,
    'mcp-tool-name': mcpToolName,
    'mcp-tool-serialize-result': mcpToolSerializeResult,
    'module-constants': moduleConstants,
    'named-export': namedExport,
    'no-injected-builder': noInjectedBuilder,
    'no-inline-graphql': noInlineGraphql,
    'no-parent-imports': noParentImports,
    'no-static-aggregate-methods': noStaticAggregateMethods,
    'props-constructor': propsConstructor,
    'query-handler-returns-paginated-result': queryHandlerReturnsPaginatedResult,
    'transport-response-dto': transportResponseDto,
    'value-object-brand': valueObjectBrand,
    'value-object-constructor': valueObjectConstructor,
    'value-object-limits': valueObjectLimits,
  } as unknown as ESLint.Plugin['rules'],
};
