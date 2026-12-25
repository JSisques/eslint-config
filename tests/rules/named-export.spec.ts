import { namedExport } from '../../src/rules/named-export.js';
import { ruleTester } from './setup.js';

const filename = '/src/contexts/notes/domain/repositories/note-read/note-read.repository.ts';
const option: { format: 'I{FileName}'; kinds: ('interface' | 'type')[] } = { format: 'I{FileName}', kinds: ['interface', 'type'] };
const options = [option] as const;
const errors = [{ messageId: 'missing' as const, data: { expected: 'INoteReadRepository', kinds: 'interface or type' } }];

ruleTester.run('named-export (DDD-40)', namedExport, {
  valid: [
    { filename, options, code: 'interface INoteReadRepository {}\nexport type { INoteReadRepository };' },
    { filename, options, code: 'interface IRead {}\nexport { type IRead as INoteReadRepository };' },
  ],
  invalid: [
    { filename, options, code: 'interface INoteReadRepository {}', errors },
    { filename, options, code: 'interface INoteReadRepository {}\nexport { type INoteReadRepository as IFoo };', errors },
    { filename, options, code: 'export class INoteReadRepository {}', errors },
    { filename, options, code: '', errors },
  ],
});
