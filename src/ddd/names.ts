import { BACKEND_PERSISTENCE } from './lists.js';
import type { IResolvedDddOptions } from './options.js';

/**
 * Files whose exported class is `{Name}` plus the suffix of the file (DDD-40): `note-create.tool.ts`
 * exports `NoteCreateTool`. The kind is read from the path, inside the folder of its layer.
 */
const CLASS_FILES = [
  { suffix: 'view-model', className: 'ViewModel', folders: ['domain/view-models'] },
  { suffix: 'exception', className: 'Exception', folders: ['domain/exceptions'] },
  { suffix: 'service', className: 'Service', folders: ['application/services'] },
  { suffix: 'repository', className: 'Repository', folders: ['infrastructure/{persistence,api}/*/repositories'] },
  {
    suffix: 'mapper',
    className: 'Mapper',
    folders: ['infrastructure/{persistence,api}/*/mappers', 'transport/*/mappers'],
  },
  { suffix: 'adapter', className: 'Adapter', folders: ['infrastructure/{contexts,apis}'] },
  { suffix: 'publisher', className: 'Publisher', folders: ['infrastructure/messaging'] },
  { suffix: 'cache', className: 'Cache', folders: ['infrastructure/cache'] },
  { suffix: 'storage', className: 'Storage', folders: ['infrastructure/storage'] },
  { suffix: 'mailer', className: 'Mailer', folders: ['infrastructure/mail'] },
  { suffix: 'controller', className: 'Controller', folders: ['transport/*/controllers'] },
  { suffix: 'resolver', className: 'Resolver', folders: ['transport/*/resolvers'] },
  { suffix: 'router', className: 'Router', folders: ['transport/*/routers'] },
  { suffix: 'registry', className: 'Registry', folders: ['transport/*/registries'] },
  { suffix: 'tool', className: 'Tool', folders: ['transport/*/tools'] },
  { suffix: 'consumer', className: 'Consumer', folders: ['transport/*/consumers'] },
  { suffix: 'job', className: 'Job', folders: ['transport/*/jobs'] },
  { suffix: 'cli', className: 'Cli', folders: ['transport/cli'] },
  { suffix: 'guard', className: 'Guard', folders: ['transport/shared/guards'] },
  { suffix: 'strategy', className: 'Strategy', folders: ['transport/shared/strategies'] },
  { suffix: 'exception-filter', className: 'ExceptionFilter', folders: ['transport/shared/exception-filters'] },
];

/** Only the backend: what a frontend calls an entity is the shape of a message or of a stored record (DDD-22). */
const ENTITY_FOLDER = `infrastructure/persistence/{${BACKEND_PERSISTENCE.join(',')}}/entities`;

interface INamedClassFiles {
  filePattern: string[];
  suffix: string;
  className: string;
}

/** Files that export no class with another name. The entity may be a class or a constant. */
export function namedClassFiles(bases: string[]): INamedClassFiles[] {
  return [
    ...CLASS_FILES.map(({ suffix, className, folders }) => ({
      filePattern: bases.flatMap((base) => folders.map((folder) => `${base}/${folder}/**/*.${suffix}.ts`)),
      suffix,
      className,
    })),
    { filePattern: bases.map((base) => `${base}/${ENTITY_FOLDER}/**/*.entity.ts`), suffix: 'entity', className: 'Entity' },
    // Directly in the context, in `src/shared/` or in the `src/` of a library.
    { filePattern: bases.map((base) => `${base}/*.module.ts`), suffix: 'module', className: 'Module' },
  ];
}

/** Files that must export a declaration that is not a class, with the options of `jsisques/named-export`. */
export function namedExportFiles(bases: string[]) {
  const files = (pattern: string) => bases.map((base) => `${base}/${pattern}`);
  return [
    { files: files('domain/primitives/**/*.primitives.ts'), option: { format: 'I{FileName}', kinds: ['interface'] } },
    { files: portFiles(bases), option: { format: 'I{FileName}', kinds: ['interface', 'type'] } },
    { files: files(`${ENTITY_FOLDER}/**/*.entity.ts`), option: { format: '{FileName}', kinds: ['class', 'const'] } },
    { files: files('transport/{mcp,trpc}/schemas/**/*.schema.ts'), option: { format: '{fileName}', kinds: ['const'] } },
  ];
}

/** Contracts that are injected by their token. */
export function portFiles(bases: string[]): string[] {
  return bases.flatMap((base) => [
    `${base}/domain/repositories/**/*.repository.ts`,
    `${base}/application/ports/**/*.port.ts`,
  ]);
}

/** The contracts of a library may be base types that nobody injects, such as `IReadRepository` of ddd-kit. */
export function tokenRequired(options: Pick<IResolvedDddOptions, 'layout'>): boolean {
  return options.layout !== 'library';
}
