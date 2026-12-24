import { noParentImports } from '../../src/rules/no-parent-imports.js';
import { ruleTester } from './setup.js';

const errors = [{ messageId: 'alias' as const }];

ruleTester.run('no-parent-imports (DDD-32)', noParentImports, {
  valid: [
    "import { a } from './a';",
    "import { a } from './nested/a';",
    "import { a } from '@/core/a';",
    "import { a } from 'package';",
    "export { a } from './a';",
    'export const a = 1;',
    "const a = import('./a');",
    'const a = import(name);',
  ],
  invalid: [
    { code: "import { a } from '../a';", errors },
    { code: "import type { A } from '../../a';", errors },
    { code: "import '../a.css';", errors },
    { code: "import { a } from '..';", errors },
    { code: "import { a } from './../a';", errors },
    { code: "export { a } from '../a';", errors },
    { code: "export * from '../a';", errors },
    { code: "const a = import('../a');", errors },
    { code: "type A = import('../a').A;", errors },
  ],
});
