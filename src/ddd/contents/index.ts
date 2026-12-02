import { createFileComposition, type FileCompositionConfig } from 'eslint-plugin-project-structure';

import type { IResolvedDddOptions } from '../options.js';

type FileRules = FileCompositionConfig['filesRules'][number];

/** Use-case files live in contexts and in the shared kernel (DDD-24). */
const useCaseFile = (kind: 'commands' | 'queries' | '{commands,queries}', suffix: string) => [
  `src/contexts/*/application/${kind}/*/*.${suffix}.ts`,
  `src/shared/application/${kind}/*/*.${suffix}.ts`,
];

/** One data-only class named after the file: properties and a constructor, no methods (DDD-17). */
function dataClass(kind: 'commands' | 'queries', suffix: string, typeName: string): FileRules {
  return {
    filePattern: useCaseFile(kind, suffix),
    allowOnlySpecifiedSelectors: true,
    rootSelectorsLimits: [{ selector: 'class', limit: 1 }],
    rules: [
      { selector: 'class', scope: 'fileExport', format: `{FileName}${typeName}`, filenamePartsToRemove: `.${suffix}` },
      { selector: 'propertyDefinition', scope: 'nestedSelectors' },
      // The plugin counts the constructor as a nested function; it is the only one allowed.
      { selector: 'function', scope: 'nestedSelectors', format: 'constructor' },
    ],
  };
}

/** One interface `I{Name}Input` / `I{Name}Result` and nothing else (DDD-4, DDD-6). */
function singleInterface(kind: 'commands' | '{commands,queries}', suffix: string, typeName: string): FileRules {
  return {
    filePattern: useCaseFile(kind, suffix),
    allowOnlySpecifiedSelectors: true,
    rootSelectorsLimits: [{ selector: 'interface', limit: 1 }],
    rules: [
      { selector: 'interface', scope: 'fileExport', format: `I{FileName}${typeName}`, filenamePartsToRemove: `.${suffix}` },
    ],
  };
}

/** One class `{Name}Handler` (DDD-17). Its `execute` contract is checked by NEST-1 and DDD-5. */
const handlerFile: FileRules = {
  filePattern: useCaseFile('{commands,queries}', 'handler'),
  allowOnlySpecifiedSelectors: true,
  rootSelectorsLimits: [{ selector: 'class', limit: 1 }],
  rules: [
    { selector: 'class', scope: 'fileExport', format: '{FileName}Handler', filenamePartsToRemove: '.handler' },
    { selector: ['propertyDefinition', 'function', 'arrowFunction'], scope: 'nestedSelectors' },
  ],
};

export function fileComposition(options: IResolvedDddOptions): FileCompositionConfig {
  return createFileComposition({
    projectRoot: options.root,
    filesRules: [
      dataClass('commands', 'command', 'Command'),
      dataClass('queries', 'query', 'Query'),
      singleInterface('{commands,queries}', 'input', 'Input'),
      singleInterface('commands', 'result', 'Result'),
      handlerFile,
    ],
  });
}
