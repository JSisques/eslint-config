import type { IndependentModulesConfig } from 'eslint-plugin-project-structure';

import { readContexts } from '../ddd/contexts.js';
import { type Module, modulesConfig } from '../ddd/imports/index.js';
import { API_IMPORTS, DOCUMENT_FOLDERS, KINDS, TECHNOLOGIES } from './kinds.js';
import type { IInternalContextsOptions, RoutesFolder } from './options.js';

const CORE = 'src/core/**';
const SHARED = 'src/shared';
const MAIN_FILE = `*.{${TECHNOLOGIES.join(',')}}.ts`;

/** The path in the own context (or in `src/shared/` itself) and in the shared kernel. */
const ownAndShared = (base: string, path: string): string[] => [...new Set([`${base}/${path}`, `${SHARED}/${path}`])];

/** Importing `api/` means its main files: hooks and stores never see a document (CTX-6). */
const targetFiles = (folder: string): string => (folder === 'api' ? `api/*/*/${MAIN_FILE}` : `${folder}/**`);

interface IFolderImports {
  name: string;
  /** Files of the folder, relative to the context. */
  files: string;
  allowed: string[];
  message: string;
  /** Specs and stories of the folder and the main file each one sits next to (CTX-3). */
  specs?: { files: string; own: string };
}

/**
 * The first matching module wins: the specs of a folder go before the folder, and `api/` goes from
 * the documents to the generic main file.
 */
function folderImports(base: string): IFolderImports[] {
  const allow = (folders: string[]) => folders.flatMap((folder) => ownAndShared(base, targetFiles(folder)));
  const message = (from: string, targets: string[]) =>
    `CTX-3: ${from} may only import ${targets.join(', ')} (own context or src/shared) and src/core`;
  const documents = ownAndShared(base, `${DOCUMENT_FOLDERS}/**`);
  const apiSpecs = (files: string) => ({ files, own: `{dirname}/${MAIN_FILE}` });
  return [
    {
      name: 'graphql documents',
      files: `${DOCUMENT_FOLDERS}/**`,
      allowed: ownAndShared(base, 'api/graphql/fragments/**'),
      message: message('a GraphQL document', ['fragments']),
    },
    {
      name: 'graphql',
      files: 'api/graphql/**',
      allowed: [...documents, ...allow(API_IMPORTS)],
      message: message('api/graphql', ['documents', ...API_IMPORTS]),
      specs: apiSpecs('api/graphql/**/*.spec.ts'),
    },
    {
      name: 'api',
      files: 'api/**',
      allowed: allow(API_IMPORTS),
      message: message('api', API_IMPORTS),
      specs: apiSpecs('api/**/*.spec.ts'),
    },
    ...KINDS.map(({ folder, suffix, imports }) => ({
      name: folder,
      files: `${folder}/**`,
      allowed: allow(imports),
      message: message(folder, imports),
      specs: { files: `${folder}/**/*.{spec,stories}.{ts,tsx}`, own: `{dirname}/*.${suffix}.{ts,tsx,astro}` },
    })),
  ];
}

function contextModules(base: string, label: string): Module[] {
  return folderImports(base).flatMap(({ name, files, allowed, message, specs }) => {
    const allowImportsFrom = [...allowed, CORE];
    const folder = { name: `${label} ${name}`, pattern: `${base}/${files}`, errorMessage: `${message}.`, allowImportsFrom };
    if (!specs) return [folder];
    return [
      {
        name: `${label} ${name} specs and stories`,
        pattern: `${base}/${specs.files}`,
        errorMessage: `${message}; a spec or a story also imports the main file of its own folder.`,
        allowImportsFrom: [specs.own, ...allowImportsFrom],
      },
      folder,
    ];
  });
}

/** `src/core/` is technical code: it never imports a context or the shared kernel (CTX-3). */
const coreModule: Module = {
  name: 'Core',
  pattern: CORE,
  errorMessage: 'CTX-3: src/core only imports src/core and packages.',
  allowImportsFrom: [CORE],
};

/**
 * Routes are thin: the framework's routing folder only imports screens and layouts, plus its own
 * files (styles, metadata) and packages (NEXT-1, ASTRO-5).
 */
function routesModule(routes: RoutesFolder): Module {
  return {
    name: 'Framework routes',
    // Next.js: every file in app/ (NEXT-1). Astro: only .astro pages; endpoints wait for Q9 (ASTRO-5).
    pattern: routes === 'pages' ? `src/${routes}/**/*.astro` : `src/${routes}/**`,
    errorMessage: `CTX-3 (NEXT-1, ASTRO-5): src/${routes} only imports screens and layouts.`,
    allowImportsFrom: [`src/${routes}/**`, `src/contexts/*/{screens,layouts}/**`, `${SHARED}/{screens,layouts}/**`],
  };
}

/** Files directly in `src/` wire the application: no module, so no limits. */
export function independentModules(options: IInternalContextsOptions & { root: string }): IndependentModulesConfig {
  return modulesConfig(options.root, [
    ...readContexts(options.root).flatMap((context) => contextModules(`src/contexts/${context}`, `Context ${context}`)),
    ...contextModules(SHARED, 'Shared kernel'),
    coreModule,
    ...(options.routes ? [routesModule(options.routes)] : []),
  ]);
}
