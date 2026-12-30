import type { TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';
import { fileWords, pascalCase } from './file-name.js';

/**
 * DDD-37: another type in the file of an aggregate repeats its props, and someone has to remember to
 * change both. Applied only to aggregate files by config.
 */
export const aggregatePropsOnly = createRule({
  name: 'aggregate-props-only',
  meta: {
    type: 'problem',
    docs: { description: 'The only type declared in the file of an aggregate is its props (DDD-37).' },
    schema: [],
    messages: {
      propsOnly:
        "DDD-37: the only type an aggregate file declares is `{{props}}`; derive it from `{{props}}`, for example `Partial<Pick<{{props}}, 'title'>>`.",
    },
  },
  defaultOptions: [],
  create(context) {
    // Without the last word, `aggregate`.
    const props = `I${pascalCase(fileWords(context.filename).slice(0, -1))}Props`;
    const check = ({ id }: TSESTree.TSInterfaceDeclaration | TSESTree.TSTypeAliasDeclaration) => {
      if (id.name !== props) context.report({ node: id, messageId: 'propsOnly', data: { props } });
    };
    return { TSInterfaceDeclaration: check, TSTypeAliasDeclaration: check };
  },
});
