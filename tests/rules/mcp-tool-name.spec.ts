import { mcpToolName } from '../../src/rules/mcp-tool-name.js';
import { ruleTester } from './setup.js';

const filename = '/src/contexts/notes/transport/mcp/tools/note-create/note-create.tool.ts';
const tool = (body: string) => ({ filename, code: `export class NoteCreateTool { ${body} }` });
const errors = [{ messageId: 'name' as const, data: { expected: 'note-create' } }];

ruleTester.run('mcp-tool-name (DDD-19)', mcpToolName, {
  valid: [
    tool('readonly name = "note-create";'),
    tool('readonly name = "note-create" as const;'),
    { filename, code: 'class Helper {}\nexport class NoteCreateTool { readonly name = "note-create"; }' },
  ],
  invalid: [
    { ...tool('readonly name = "create-note";'), errors },
    { filename, code: 'class NoteCreateTool { readonly name = "create-note"; }\nexport { NoteCreateTool };', errors },
    { ...tool('readonly name = TOOL_NAME;'), errors },
    { ...tool('get name() { return "note-create"; }'), errors },
    { ...tool('static readonly name = "note-create";'), errors },
    { ...tool('readonly name: string;'), errors },
    { ...tool('execute() {}'), errors },
  ],
});
