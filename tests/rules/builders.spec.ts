import { builderBuildsAggregate } from '../../src/rules/builder-builds-aggregate.js';
import { builderConstructor } from '../../src/rules/builder-constructor.js';
import { noInjectedBuilder } from '../../src/rules/no-injected-builder.js';
import { ruleTester } from './setup.js';

ruleTester.run('no-injected-builder (DDD-26)', noInjectedBuilder, {
  valid: [
    'class PlantCreateHandler { constructor(private readonly factory: IPlantBuilderFactory) {} }',
    'class PlantCreateHandler { constructor(factory: IPlantBuilderFactory, repo: IPlantWriteRepository) {} }',
    'class PlantCreateHandler { @Inject(TOKEN) private readonly factory!: IPlantBuilderFactory; }',
    'class PlantBuilderSpec { private builder!: PlantBuilder; }',
    'class PlantBuilderFactory { create(): PlantBuilder { return new PlantBuilder(); } }',
  ],
  invalid: [
    {
      code: 'class PlantCreateHandler { constructor(private readonly builder: PlantBuilder) {} }',
      errors: [{ messageId: 'injectFactory' }],
    },
    {
      code: 'class PlantCreateHandler { constructor(repo: IRepo, builder: PlantBuilder) {} }',
      errors: [{ messageId: 'injectFactory' }],
    },
    {
      code: 'class PlantCreateHandler { @Inject(TOKEN) private readonly builder!: PlantBuilder; }',
      errors: [{ messageId: 'injectFactory' }],
    },
    {
      code: 'class PlantCreateHandler { @Inject() builder: PlantBuilder; }',
      errors: [{ messageId: 'injectFactory' }],
    },
  ],
});

ruleTester.run('builder-constructor (DDD-26)', builderConstructor, {
  valid: [
    'export class PlantBuilder extends Builder<PlantAggregate> {}',
    'export class PlantBuilder extends Builder<PlantAggregate> { constructor() { super(); } withName(name: PlantNameValueObject): this { return this; } }',
  ],
  invalid: [
    {
      code: 'export class PlantBuilder extends Builder<PlantAggregate> { constructor(private readonly seed: string) { super(); } }',
      errors: [{ messageId: 'noParameters' }],
    },
  ],
});

ruleTester.run('builder-builds-aggregate (DDD-26)', builderBuildsAggregate, {
  valid: [
    'class PlantBuilder { build(): PlantAggregate { return x; } }',
    'class PlantBuilder { build() { return x; } }',
  ],
  invalid: [
    {
      code: 'class PlantBuilder { build(): PlantViewModel { return x; } }',
      errors: [{ messageId: 'aggregateOnly' }],
    },
    {
      code: 'class PlantBuilder { buildViewModel(): PlantViewModel { return x; } build(): PlantAggregate { return y; } }',
      errors: [{ messageId: 'aggregateOnly' }],
    },
  ],
});
