import { queryHandlerReturnsPaginatedResult } from '../../src/rules/query-handler-returns-paginated-result.js';
import { ruleTester } from './setup.js';

ruleTester.run('query-handler-returns-paginated-result (DDD-5)', queryHandlerReturnsPaginatedResult, {
  valid: [
    'export class PlantFindByIdHandler { async execute(query: Q): Promise<PaginatedResult<PlantViewModel>> { return x; } }',
    'export class PlantFindByIdHandler { execute(query: Q): PaginatedResult<PlantViewModel> { return x; } }',
    'export class PlantFindByIdHandler { private map(): PlantViewModel { return x; } async execute(): Promise<PaginatedResult<PlantViewModel>> { return x; } }',
  ],
  invalid: [
    {
      code: 'export class PlantFindByIdHandler { async execute(query: Q) { return x; } }',
      errors: [{ messageId: 'missingAnnotation' }],
    },
    {
      code: 'export class PlantFindByIdHandler { async execute(query: Q): Promise<PlantViewModel> { return x; } }',
      errors: [{ messageId: 'notPaginated' }],
    },
    {
      code: 'export class PlantFindByIdHandler { async execute(query: Q): Promise<PlantViewModel[]> { return x; } }',
      errors: [{ messageId: 'notPaginated' }],
    },
    {
      code: 'export class PlantFindByIdHandler { execute = async (query: Q): Promise<PlantViewModel> => x; }',
      errors: [{ messageId: 'notPaginated' }],
    },
  ],
});
