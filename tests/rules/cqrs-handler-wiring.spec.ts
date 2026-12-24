import { cqrsHandlerWiring } from '../../src/rules/cqrs-handler-wiring.js';
import { ruleTester } from './setup.js';

const command = { options: [{ kind: 'command' }] as [{ kind: 'command' }] };
const query = { options: [{ kind: 'query' }] as [{ kind: 'query' }] };
const DDD_KIT = "import type { IQueryHandler } from '@jsisques/ddd-kit/application';\n";

ruleTester.run('cqrs-handler-wiring (NEST-1)', cqrsHandlerWiring, {
  valid: [
    {
      ...command,
      code: '@CommandHandler(PlantCreateCommand)\nexport class PlantCreateHandler implements ICommandHandler<PlantCreateCommand> {}',
    },
    {
      ...query,
      code: '@QueryHandler(PlantFindByIdQuery)\nexport class PlantFindByIdHandler implements IQueryHandler<PlantFindByIdQuery, PaginatedResult<PlantViewModel>> {}',
    },
    {
      ...query,
      code: `${DDD_KIT}@QueryHandler(PlantFindByIdQuery)\nexport class PlantFindByIdHandler implements IQueryHandler<PlantFindByIdQuery> {}`,
    },
  ],
  invalid: [
    {
      ...command,
      code: 'export class PlantCreateHandler implements ICommandHandler<PlantCreateCommand> {}',
      errors: [{ messageId: 'decorator' }],
    },
    {
      ...command,
      code: '@CommandHandler(OtherCommand)\nexport class PlantCreateHandler implements ICommandHandler<PlantCreateCommand> {}',
      errors: [{ messageId: 'decorator' }],
    },
    {
      ...command,
      code: '@CommandHandler(PlantCreateCommand)\nexport class PlantCreateHandler {}',
      errors: [{ messageId: 'implements' }],
    },
    {
      ...command,
      code: '@CommandHandler(PlantCreateCommand)\nexport class PlantCreateHandler implements ICommandHandler<OtherCommand> {}',
      errors: [{ messageId: 'implements' }],
    },
    {
      ...query,
      code: '@QueryHandler(PlantFindByIdQuery)\nexport class PlantFindByIdHandler implements IQueryHandler<PlantFindByIdQuery, PlantViewModel> {}',
      errors: [{ messageId: 'implements' }],
    },
    {
      ...query,
      code: '@CommandHandler(PlantFindByIdQuery)\nexport class PlantFindByIdHandler implements IQueryHandler<PlantFindByIdQuery, PaginatedResult<PlantViewModel>> {}',
      errors: [{ messageId: 'decorator' }],
    },
    {
      ...query,
      code: `${DDD_KIT}@QueryHandler(PlantFindByIdQuery)\nexport class PlantFindByIdHandler implements IQueryHandler<OtherQuery> {}`,
      errors: [{ messageId: 'implements' }],
    },
    {
      ...query,
      code: "import { type IQueryHandler } from '@nestjs/cqrs';\n@QueryHandler(PlantFindByIdQuery)\nexport class PlantFindByIdHandler implements IQueryHandler<PlantFindByIdQuery> {}",
      errors: [{ messageId: 'implements' }],
    },
  ],
});
