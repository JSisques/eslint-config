import { createRule } from './create-rule.js';
import { importsValueObject } from './type-names.js';

/**
 * DDD-35: the input of a command is what a transport can build. With value objects in it, each
 * transport would repeat the conversion that belongs to the constructor of the command.
 */
export const commandInputPlainValues = createRule({
  name: 'command-input-plain-values',
  meta: {
    type: 'problem',
    docs: { description: 'The input of a command has no value objects (DDD-35).' },
    schema: [],
    messages: {
      valueObject:
        'DDD-35: the input of a command has plain values; the constructor of the command creates the value objects.',
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      ImportDeclaration(node) {
        if (importsValueObject(node)) context.report({ node, messageId: 'valueObject' });
      },
    };
  },
});
