import { AST_NODE_TYPES } from '@typescript-eslint/utils';

import { exportedDeclarations } from './ast.js';
import { createRule } from './create-rule.js';
import { fileWords, pascalCase } from './file-name.js';

const KINDS = {
  class: AST_NODE_TYPES.ClassDeclaration,
  const: AST_NODE_TYPES.VariableDeclarator,
  interface: AST_NODE_TYPES.TSInterfaceDeclaration,
  type: AST_NODE_TYPES.TSTypeAliasDeclaration,
};

interface IOption {
  format: 'I{FileName}' | '{FileName}' | '{fileName}';
  kinds: (keyof typeof KINDS)[];
}

function expectedName(filename: string, format: IOption['format']): string {
  const name = pascalCase(fileWords(filename));
  if (format === 'I{FileName}') return `I${name}`;
  return format === '{FileName}' ? name : name.charAt(0).toLowerCase() + name.slice(1);
}

/**
 * DDD-40: the main export of a file is named after it. `file-composition` can only limit names, so it
 * cannot ask for one export and leave the others of the file free.
 */
export const namedExport = createRule<[IOption], 'missing'>({
  name: 'named-export',
  meta: {
    type: 'problem',
    docs: { description: 'A file exports the declaration named after it (DDD-40).' },
    schema: [
      {
        type: 'object',
        properties: {
          format: { type: 'string', enum: ['I{FileName}', '{FileName}', '{fileName}'] },
          kinds: { type: 'array', items: { type: 'string', enum: Object.keys(KINDS) }, minItems: 1 },
        },
        required: ['format', 'kinds'],
        additionalProperties: false,
      },
    ],
    messages: { missing: 'DDD-40: this file exports `{{expected}}` ({{kinds}}), named after the file.' },
  },
  defaultOptions: [{ format: '{FileName}', kinds: ['class'] }],
  create(context, [{ format, kinds }]) {
    const types: AST_NODE_TYPES[] = kinds.map((kind) => KINDS[kind]);
    const expected = expectedName(context.filename, format);
    return {
      Program(program) {
        const exported = exportedDeclarations(program);
        if (exported.some(({ name, node }) => name === expected && types.includes(node.type))) return;
        // `file-composition` already reports the name of an exported class.
        if (kinds.includes('class') && exported.some(({ node }) => node.type === KINDS.class)) return;
        context.report({ node: program, messageId: 'missing', data: { expected, kinds: kinds.join(' or ') } });
      },
    };
  },
});
