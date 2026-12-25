import { entityNames } from '../../src/rules/entity-names.js';
import { ruleTester } from './setup.js';

const IMPORT = 'import { defineEntity } from "@mikro-orm/core";\n';
const entity = (properties: string) => `${IMPORT}export const NoteEntity = defineEntity({ ${properties} });`;

const nameError = { messageId: 'name' as const, data: { expected: 'NoteEntity' } };
const tableError = { messageId: 'tableName' as const };

ruleTester.run('entity-names (DDD-41)', entityNames, {
  valid: [
    entity('name: "NoteEntity", properties'),
    // A property of the entity can have any name.
    entity('name: "NoteEntity", properties: { name: p.string(), tableName: p.string() }'),
    // Without an exported constant there is nothing to compare the name with.
    `${IMPORT}const schema = defineEntity({ name: "Note", properties });\nexport class Note extends schema.class {}`,
    // Only the function of MikroORM is checked.
    'import { defineEntity } from "./define-entity";\nexport const NoteEntity = defineEntity({ name: "Noet", tableName: "notes" });',
    'import { defineConfig } from "@mikro-orm/core";\nexport const NoteEntity = defineConfig({ name: "Noet", tableName: "notes" });',
    'export const NoteEntity = defineEntity({ name: "Noet", tableName: "notes" });',
  ],
  invalid: [
    { code: entity('name: "NoetEntity", properties'), errors: [nameError], output: entity('name: "NoteEntity", properties') },
    { code: entity("name: 'NoetEntity', properties"), errors: [nameError], output: entity("name: 'NoteEntity', properties") },
    { code: entity('name: NAME, properties'), errors: [nameError], output: entity('name: "NoteEntity", properties') },
    { code: entity('name, properties'), errors: [nameError], output: entity('name: "NoteEntity", properties') },
    {
      code: `${IMPORT}const NoteEntity = defineEntity({ name: "Noet" });\nexport { NoteEntity };`,
      errors: [nameError],
      output: `${IMPORT}const NoteEntity = defineEntity({ name: "NoteEntity" });\nexport { NoteEntity };`,
    },
    {
      code: 'import { defineEntity as define } from "@mikro-orm/postgresql";\nexport const NoteEntity = define({ name: "Noet" });',
      errors: [nameError],
      output: 'import { defineEntity as define } from "@mikro-orm/postgresql";\nexport const NoteEntity = define({ name: "NoteEntity" });',
    },
    // The table is never fixed: removing the text can change the database.
    { code: entity('name: "NoteEntity", tableName: "notes", properties'), errors: [tableError], output: null },
    { code: entity('name: "NoteEntity", tableName: "note", properties'), errors: [tableError], output: null },
    { code: entity('name: "NoteEntity", tableName: TABLE_NAME, properties'), errors: [tableError], output: null },
  ],
});
