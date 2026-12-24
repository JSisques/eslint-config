import { propsConstructor } from '../../src/rules/props-constructor.js';
import { ruleTester } from './setup.js';

ruleTester.run('props-constructor (DDD-8)', propsConstructor, {
  valid: [
    'export class PlantCreateCommand { readonly name: string; constructor(props: IPlantCreateInput) { this.name = props.name; } }',
    'export class PlantRenamedEvent { constructor(props: IPlantRenamedProps) {} }',
    'export class PlantNotFoundException extends Error {}',
    'export class PlantAggregate { constructor(props: Readonly<IPlantProps>) {} }',
  ],
  invalid: [
    {
      code: 'export class PlantCreateCommand { constructor(name: string, speciesId: string) {} }',
      errors: [{ messageId: 'singleProps' }],
    },
    {
      code: 'export class PlantRenamedEvent { constructor(value: string) {} }',
      errors: [{ messageId: 'interfaceTyped' }],
    },
    {
      code: 'export class PlantRenamedEvent { constructor(props) {} }',
      errors: [{ messageId: 'interfaceTyped' }],
    },
    {
      code: 'export class PlantRenamedEvent { constructor(props: { value: string }) {} }',
      errors: [{ messageId: 'interfaceTyped' }],
    },
    {
      code: 'export class PlantRenamedEvent { constructor(private readonly props: IPlantRenamedProps) {} }',
      errors: [{ messageId: 'interfaceTyped' }],
    },
    {
      code: 'export class PlantRenamedEvent { constructor() {} }',
      errors: [{ messageId: 'singleProps' }],
    },
  ],
});
