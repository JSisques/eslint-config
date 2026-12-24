# NestJS conventions

Status: draft. Rules for the `@jsisques/eslint-config/nestjs` entry point. They only exist because of NestJS; framework-free rules live in [ddd.md](./ddd.md) (criterion DDD-0).

The entry point is a factory: `nestjs({ severity: 'warn' })` downgrades this package's own rules to warnings (default `'error'`, issue #28); upstream preset severities stay untouched.

## Decisions

### NEST-1. CQRS handlers are wired with `@nestjs/cqrs` or `@jsisques/nestjs-kit/cqrs`

- `{Name}Handler` in `commands/{name}/` is decorated with `@CommandHandler({Name}Command)` and implements `ICommandHandler<{Name}Command>`.
- `{Name}Handler` in `queries/{name}/` is decorated with `@QueryHandler({Name}Query)` and implements `IQueryHandler<{Name}Query, PaginatedResult<{X}ViewModel>>`; the second type argument enforces DDD-5 at the type level.
- With the `IQueryHandler` of `@jsisques/ddd-kit`, which takes the result from the query, the contract is `IQueryHandler<{Name}Query>`. DDD-5 still checks the return type of `execute`.
- Decided 2026-11-28 (was proposal P1).

### NEST-2. No NestJS in `domain`

- `@nestjs/*` imports are forbidden in `domain`.
- This also keeps `@Injectable()` off builders and builder factories (both live in `domain`); the factory is registered in the context module with `{ provide: TOKEN, useClass: Factory }` (DDD-26).
- Consequence: aggregates stop extending `AggregateRoot` from `@nestjs/cqrs`; a framework-free base aggregate comes from a kit (see `../kits/README.md`).
- Decided 2026-11-28 (was proposal P1).
