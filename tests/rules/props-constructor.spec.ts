import { propsConstructor } from '../../src/rules/props-constructor.js';
import { ruleTester } from './setup.js';

ruleTester.run('props-constructor (DDD-8)', propsConstructor, {
  valid: [
    'export class PlantCreateCommand { readonly name: string; constructor(props: IPlantCreateInput) { this.name = props.name; } }',
    'export class PlantNameVo { constructor(props: IPlantNameProps) {} }',
    'export class PlantNotFoundException extends Error {}',
    'export class PlantAggregate { constructor(props: Readonly<IPlantProps>) {} }',
  ],
  invalid: [
    {
      code: 'export class PlantCreateCommand { constructor(name: string, speciesId: string) {} }',
      errors: [{ messageId: 'singleProps' }],
    },
    {
      code: 'export class PlantNameVo { constructor(value: string) {} }',
      errors: [{ messageId: 'interfaceTyped' }],
    },
    {
      code: 'export class PlantNameVo { constructor(props) {} }',
      errors: [{ messageId: 'interfaceTyped' }],
    },
    {
      code: 'export class PlantNameVo { constructor(props: { value: string }) {} }',
      errors: [{ messageId: 'interfaceTyped' }],
    },
    {
      code: 'export class PlantNameVo { constructor(private readonly props: IPlantNameProps) {} }',
      errors: [{ messageId: 'interfaceTyped' }],
    },
    {
      code: 'export class PlantNameVo { constructor() {} }',
      errors: [{ messageId: 'singleProps' }],
    },
  ],
});
