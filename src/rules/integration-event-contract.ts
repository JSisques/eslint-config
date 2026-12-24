import { basename, dirname } from 'node:path';

import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';

import { createRule } from './create-rule.js';

/** The fields of `IEventContract` in ddd-kit. */
const FIELDS = ['name', 'version', 'payload'];

const VERSION_SUFFIX = /-v(\d+)$/;

/** The value itself, without `as` or `satisfies`. */
function unwrap(node: TSESTree.Node | null | undefined): TSESTree.Node | null | undefined {
  return node?.type === AST_NODE_TYPES.TSAsExpression || node?.type === AST_NODE_TYPES.TSSatisfiesExpression
    ? unwrap(node.expression)
    : node;
}

/** The object of the contract, written directly or as the first argument of a call. */
function contractObject(init: TSESTree.Expression | null): TSESTree.ObjectExpression | undefined {
  const value = unwrap(init);
  const object = value?.type === AST_NODE_TYPES.CallExpression ? unwrap(value.arguments[0]) : value;
  return object?.type === AST_NODE_TYPES.ObjectExpression ? object : undefined;
}

/** Name of a field, or undefined for a spread or a computed key. */
function fieldName(member: TSESTree.ObjectLiteralElement): string | undefined {
  if (member.type !== AST_NODE_TYPES.Property || member.computed) return undefined;
  return member.key.type === AST_NODE_TYPES.Identifier ? member.key.name : String(member.key.value);
}

function literalValue(node: TSESTree.Node): unknown {
  const value = unwrap(node);
  return value?.type === AST_NODE_TYPES.Literal ? value.value : undefined;
}

/**
 * DDD-38: the contract is what other contexts and applications rely on, so its name and its version
 * are read from the file and match the folder: `note-created-v2/` holds version 2 of `note.created`.
 */
export const integrationEventContract = createRule({
  name: 'integration-event-contract',
  meta: {
    type: 'problem',
    docs: { description: 'An integration event contract has a name, a version and a payload that match its file (DDD-38).' },
    schema: [],
    messages: {
      file: 'DDD-38: the file is named after its folder: `{{folder}}.integration-event.ts`.',
      contract: 'DDD-38: an integration event file declares its contract as an object with `name`, `version` and `payload`.',
      missing: 'DDD-38: the contract has no `{{field}}`; it has exactly `name`, `version` and `payload`.',
      extra: 'DDD-38: the contract has exactly `name`, `version` and `payload`; remove `{{field}}`.',
      version: 'DDD-38: `version` is a literal integer, 1 or more.',
      name: 'DDD-38: `name` is a literal text that matches the file: with its dots replaced by hyphens, it is `{{expected}}`.',
      fileVersion: 'DDD-38: the version of this file is {{expected}}; version {n} above 1 goes in a folder that ends in `-v{n}`.',
    },
  },
  defaultOptions: [],
  create(context) {
    const file = basename(context.filename, '.integration-event.ts');
    const folder = basename(dirname(context.filename));
    const expectedName = file.replace(VERSION_SUFFIX, '');
    const expectedVersion = Number(VERSION_SUFFIX.exec(file)?.[1] ?? 1);

    const checkName = (node: TSESTree.Node): void => {
      const name = literalValue(node);
      if (typeof name !== 'string' || name.replaceAll('.', '-') !== expectedName) {
        context.report({ node, messageId: 'name', data: { expected: expectedName } });
      }
    };

    const checkVersion = (node: TSESTree.Node): void => {
      const version = literalValue(node);
      if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
        context.report({ node, messageId: 'version' });
      } else if (version !== expectedVersion) {
        context.report({ node, messageId: 'fileVersion', data: { expected: expectedVersion } });
      }
    };

    const checkContract = (object: TSESTree.ObjectExpression): void => {
      for (const field of FIELDS.filter((name) => !object.properties.some((member) => fieldName(member) === name))) {
        context.report({ node: object, messageId: 'missing', data: { field } });
      }
      for (const member of object.properties) {
        const field = fieldName(member);
        if (member.type !== AST_NODE_TYPES.Property || !field || !FIELDS.includes(field)) {
          context.report({ node: member, messageId: 'extra', data: { field: field ?? context.sourceCode.getText(member) } });
        } else if (field === 'name') {
          checkName(member.value);
        } else if (field === 'version') {
          checkVersion(member.value);
        }
      }
    };

    return {
      Program(program) {
        if (file !== folder) context.report({ node: program, messageId: 'file', data: { folder } });
        // file-composition allows a single constant in this file, so the first one is the contract.
        const [declarator] = program.body.flatMap((statement) => {
          const declaration = statement.type === AST_NODE_TYPES.ExportNamedDeclaration ? statement.declaration : statement;
          return declaration?.type === AST_NODE_TYPES.VariableDeclaration ? declaration.declarations : [];
        });
        const object = declarator && contractObject(declarator.init);
        if (object) checkContract(object);
        else context.report({ node: declarator ?? program, messageId: 'contract' });
      },
    };
  },
});
