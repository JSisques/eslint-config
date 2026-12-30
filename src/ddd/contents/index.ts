import { createFileComposition, type FileCompositionConfig } from 'eslint-plugin-project-structure';

import { namedClassFiles } from '../names.js';
import { type IResolvedDddOptions, integrationEventFiles, layerBases } from '../options.js';

type FileRules = FileCompositionConfig['filesRules'][number];

/** Use-case files live in every layer base: contexts and shared kernel, or a library's `src/` (DDD-24). */
const useCaseFile = (bases: string[], kind: 'commands' | 'queries' | '{commands,queries}', suffix: string) =>
  bases.map((base) => `${base}/application/${kind}/*/*.${suffix}.ts`);

/** Local variables with any name inside the methods of a class. */
const localVariables: NonNullable<FileRules['rules']>[number] = {
  selector: ['variable', 'variableExpression'],
  scope: 'nestedSelectors',
  format: '.+',
};

/**
 * One data-only class named after the file: properties and a constructor, no methods (DDD-17). The
 * constructor of a command converts its input (DDD-35), so it may hold local variables.
 */
function dataClass(bases: string[], kind: 'commands' | 'queries', suffix: string, typeName: string): FileRules {
  return {
    filePattern: useCaseFile(bases, kind, suffix),
    allowOnlySpecifiedSelectors: true,
    rootSelectorsLimits: [{ selector: 'class', limit: 1 }],
    rules: [
      { selector: 'class', scope: 'fileExport', format: `{FileName}${typeName}`, filenamePartsToRemove: `.${suffix}` },
      { selector: 'propertyDefinition', scope: 'nestedSelectors' },
      // The plugin counts the constructor as a nested function; it is the only one allowed.
      { selector: 'function', scope: 'nestedSelectors', format: 'constructor' },
      ...(kind === 'commands' ? [localVariables] : []),
    ],
  };
}

/**
 * One `I{Name}Input` / `I{Name}Result` and nothing else (DDD-4, DDD-6). An input may also be a type,
 * so it can be derived from the primitives of the aggregate (DDD-35).
 */
function singleShape(
  bases: string[],
  kind: 'commands' | '{commands,queries}',
  suffix: string,
  typeName: string,
  selector: ('interface' | 'type')[],
): FileRules {
  return {
    filePattern: useCaseFile(bases, kind, suffix),
    allowOnlySpecifiedSelectors: true,
    rootSelectorsLimits: [{ selector, limit: 1 }],
    rules: [
      { selector, scope: 'fileExport', format: `I{FileName}${typeName}`, filenamePartsToRemove: `.${suffix}` },
    ],
  };
}

/**
 * One class `{Name}Handler` (DDD-17), whose methods may hold local variables with any name. Its
 * `execute` contract is checked by NEST-1 and DDD-5.
 */
const handlerFile = (bases: string[]): FileRules => ({
  filePattern: useCaseFile(bases, '{commands,queries}', 'handler'),
  allowOnlySpecifiedSelectors: true,
  rootSelectorsLimits: [{ selector: 'class', limit: 1 }],
  rules: [
    { selector: 'class', scope: 'fileExport', format: '{FileName}Handler', filenamePartsToRemove: '.handler' },
    { selector: ['propertyDefinition', 'function', 'arrowFunction'], scope: 'nestedSelectors' },
    localVariables,
  ],
});

/**
 * A constants file exports exactly one literal constant named after the file (DDD-15). Arrays and
 * objects of literals count as `variable`; call results are `variableExpression` and are rejected.
 * One type may sit next to it, so a closed value set keeps its derived union in the same file
 * (`SORT_DIRECTIONS` and `SortDirection`); its name is free because singular/plural cannot be derived.
 */
const constantsFile: FileRules = {
  filePattern: 'src/**/*.constants.ts',
  allowOnlySpecifiedSelectors: true,
  rootSelectorsLimits: [
    { selector: 'variable', limit: 1 },
    { selector: 'type', limit: 1 },
  ],
  rules: [
    { selector: 'variable', scope: 'fileExport', format: '{FILE_NAME}', filenamePartsToRemove: '.constants' },
    { selector: 'type', scope: 'fileExport', format: '{PascalCase}' },
  ],
};

/**
 * One contract `{name}Contract`, one type `{Name}Payload` and nothing else (DDD-38). The plugin sees
 * an object as `variable` and the result of a call as `variableExpression`; both are a contract.
 */
function integrationEventFile(options: IResolvedDddOptions): FileRules[] {
  const filePattern = integrationEventFiles(options);
  if (filePattern.length === 0) return [];
  const filenamePartsToRemove = '.integration-event';
  return [
    {
      filePattern,
      allowOnlySpecifiedSelectors: true,
      rootSelectorsLimits: [
        { selector: ['variable', 'variableExpression'], limit: 1 },
        { selector: 'type', limit: 1 },
      ],
      rules: [
        {
          selector: ['variable', 'variableExpression'],
          scope: 'fileExport',
          format: '{fileName}Contract',
          filenamePartsToRemove,
        },
        { selector: 'type', scope: 'fileExport', format: '{FileName}Payload', filenamePartsToRemove },
      ],
    },
  ];
}

/** DTOs of every protocol, in every layer base (DDD-20). */
const dtoFile = (bases: string[], suffix: string) => bases.map((base) => `${base}/transport/*/dtos/*/*.${suffix}.dto.ts`);

/**
 * One DTO named after the file and nothing else (DDD-20). What is inside the class or the schema is
 * free. A request may be a schema instead of a class; it is made by a call, so a `variableExpression`.
 */
const dtoFiles = (bases: string[]): FileRules[] => [
  {
    filePattern: dtoFile(bases, 'response'),
    allowOnlySpecifiedSelectors: { fileExport: true, fileRoot: true, nestedSelectors: false },
    rootSelectorsLimits: [{ selector: 'class', limit: 1 }],
    rules: [
      { selector: 'class', scope: 'fileExport', format: '{FileName}ResponseDto', filenamePartsToRemove: '.response.dto' },
    ],
  },
  {
    filePattern: dtoFile(bases, 'request'),
    allowOnlySpecifiedSelectors: { fileExport: true, fileRoot: true, nestedSelectors: false },
    rootSelectorsLimits: [{ selector: ['class', 'variableExpression'], limit: 1 }],
    rules: [
      { selector: 'class', scope: 'fileExport', format: '{FileName}RequestDto', filenamePartsToRemove: '.request.dto' },
      {
        selector: 'variableExpression',
        scope: 'fileExport',
        format: '{fileName}RequestSchema',
        filenamePartsToRemove: '.request.dto',
      },
    ],
  },
];

/** One exported document `{NAME}_QUERY`, `{NAME}_MUTATION` or `{NAME}_FRAGMENT` and nothing else (DDD-22). */
export const documentFile = (filePattern: string[], suffix: string, constant: string): FileRules => ({
  filePattern,
  allowOnlySpecifiedSelectors: true,
  rootSelectorsLimits: [{ selector: 'variableExpression', limit: 1 }],
  rules: [
    {
      selector: 'variableExpression',
      scope: 'fileExport',
      format: `{FILE_NAME}_${constant}`,
      filenamePartsToRemove: `.${suffix}`,
    },
  ],
});

/** One interface `I{Name}GraphqlResponse` or `I{Name}RestResponse` and nothing else (DDD-22). */
const responseFile = (bases: string[], protocol: 'graphql' | 'rest', typeName: string): FileRules => ({
  filePattern: bases.map((base) => `${base}/infrastructure/api/${protocol}/responses/*/*.${protocol}-response.ts`),
  allowOnlySpecifiedSelectors: true,
  rootSelectorsLimits: [{ selector: 'interface', limit: 1 }],
  rules: [
    {
      selector: 'interface',
      scope: 'fileExport',
      format: `I{FileName}${typeName}`,
      filenamePartsToRemove: `.${protocol}-response`,
    },
  ],
});

/** Only for projects that declare `graphql` in the `api` option (DDD-22). */
function graphqlFiles(options: IResolvedDddOptions, bases: string[]): FileRules[] {
  if (!options.api?.includes('graphql')) return [];
  const document = (folder: string, suffix: string, constant: string) =>
    documentFile(bases.map((base) => `${base}/infrastructure/api/graphql/${folder}/*/*.${suffix}.ts`), suffix, constant);
  return [
    document('queries', 'graphql-query', 'QUERY'),
    document('mutations', 'graphql-mutation', 'MUTATION'),
    document('fragments', 'graphql-fragment', 'FRAGMENT'),
    responseFile(bases, 'graphql', 'GraphqlResponse'),
  ];
}

/** Only for projects that declare `rest` in the `api` option (DDD-22). */
function restFiles(options: IResolvedDddOptions, bases: string[]): FileRules[] {
  if (!options.api?.includes('rest')) return [];
  return [responseFile(bases, 'rest', 'RestResponse')];
}

/**
 * What the main file of a presentation kind exports, besides types and interfaces (DDD-28). The name
 * is fixed, so a second component, hook or store is an error. What is not exported is free.
 */
export const presentationFile = (filePattern: string[], suffix: string, format: string | string[]): FileRules => ({
  filePattern,
  allowOnlySpecifiedSelectors: { fileExport: true, fileRoot: false, nestedSelectors: false },
  rules: [
    {
      // `memo()`, `forwardRef()` and `create()` are calls, so a `variableExpression`.
      selector: ['function', 'arrowFunction', 'variableExpression', 'class'],
      scope: 'fileExport',
      format,
      filenamePartsToRemove: `.${suffix}`,
    },
    { selector: ['type', 'interface'], scope: 'fileExport', format: '{PascalCase}' },
  ],
});

/** Only for libraries with the `presentation` driving layer (DDD-28). */
function presentationFiles(options: IResolvedDddOptions, bases: string[]): FileRules[] {
  if (!options.drivingLayers.includes('presentation')) return [];
  const file = (folder: string, suffix: string, extension: string, format: string | string[]) =>
    presentationFile(
      bases.map((base) => `${base}/presentation/${folder}/*/*.${suffix}.${extension}`),
      suffix,
      format,
    );
  return [
    // Without rules: a story exports many constants, which DDD-15 would reject.
    { filePattern: bases.map((base) => `${base}/presentation/**/*.{spec,stories}.{ts,tsx}`) },
    file('components', 'component', 'tsx', '{FileName}'),
    file('screens', 'screen', 'tsx', '{FileName}Screen'),
    file('layouts', 'layout', 'tsx', '{FileName}Layout'),
    file('providers', 'provider', 'tsx', '{FileName}Provider'),
    file('hooks', 'hook', 'ts', '{fileName}'),
    // `$note` is a store that is not a hook, such as the ones of nanostores.
    file('stores', 'store', 'ts', ['use{FileName}Store', '\\${fileName}']),
  ];
}

/** Every kind of exported declaration except a class and a literal constant, with any name. */
const otherExports: FileRules['rules'] = [
  {
    selector: ['function', 'arrowFunction', 'type', 'interface', 'enum', 'variableExpression'],
    scope: 'fileExport',
    // The plugin defaults to {camelCase}; only what is exported matters here, not its name.
    format: ['{camelCase}', '{PascalCase}', '{SNAKE_CASE}'],
  },
];

/**
 * The exported class is `{Name}` plus the word of its kind, and there is no other: `{Name}Aggregate`,
 * whose name events store as `aggregateType` (DDD-37), `{Name}ValueObject` (DDD-39), `{Name}Event`
 * (DDD-36), `{Name}Builder` (DDD-26) and the kinds of DDD-40. Any other declaration stays allowed,
 * except an exported literal constant (DDD-15).
 */
const namedClassFile = (filePattern: string[], suffix: string, className: string): FileRules => ({
  filePattern,
  allowOnlySpecifiedSelectors: { fileExport: true, fileRoot: false, nestedSelectors: false },
  rules: [
    { selector: 'class', scope: 'fileExport', format: `{FileName}${className}`, filenamePartsToRemove: `.${suffix}` },
    ...otherExports,
  ],
});

const domainFile = (bases: string[], folder: string, suffix: string) =>
  bases.map((base) => `${base}/domain/${folder}/**/*.${suffix}.ts`);

/**
 * Anywhere else an exported literal constant is an error: shared constants need their own file
 * (DDD-15). Every other export kind stays allowed, and non-exported constants stay private.
 */
const noExportedConstants: FileRules = {
  filePattern: 'src/**/*.{ts,tsx,mts,cts}',
  allowOnlySpecifiedSelectors: { fileExport: true, fileRoot: false, nestedSelectors: false },
  rules: [
    { selector: 'class', scope: 'fileExport', format: ['{camelCase}', '{PascalCase}', '{SNAKE_CASE}'] },
    ...otherExports,
  ],
};

export function fileComposition(options: IResolvedDddOptions): FileCompositionConfig {
  const bases = layerBases(options);
  return createFileComposition({
    projectRoot: options.root,
    filesRules: [
      dataClass(bases, 'commands', 'command', 'Command'),
      dataClass(bases, 'queries', 'query', 'Query'),
      singleShape(bases, '{commands,queries}', 'input', 'Input', ['interface', 'type']),
      singleShape(bases, 'commands', 'result', 'Result', ['interface']),
      handlerFile(bases),
      namedClassFile(domainFile(bases, 'aggregates', 'aggregate'), 'aggregate', 'Aggregate'),
      namedClassFile(domainFile(bases, 'value-objects', 'vo'), 'vo', 'ValueObject'),
      namedClassFile(domainFile(bases, 'events', 'event'), 'event', 'Event'),
      namedClassFile(domainFile(bases, 'builders', 'builder'), 'builder', 'Builder'),
      ...namedClassFiles(bases).map(({ filePattern, suffix, className }) =>
        namedClassFile(filePattern, suffix, className),
      ),
      constantsFile,
      ...integrationEventFile(options),
      ...dtoFiles(bases),
      ...graphqlFiles(options, bases),
      ...restFiles(options, bases),
      ...presentationFiles(options, bases),
      // Last: the first matching file rule wins.
      noExportedConstants,
    ],
  });
}
