import { mcpToolSerializeResult } from '../../src/rules/mcp-tool-serialize-result.js';
import { ruleTester } from './setup.js';

ruleTester.run('mcp-tool-serialize-result (DDD-20)', mcpToolSerializeResult, {
  valid: [
    'export class NoteFindTool implements IMcpTool { serializeResult(page: Page): string { return x; } }',
    'export class NoteFindTool implements IMcpTool { serializeResult = (page: Page): string => x; }',
    // Only the tool is checked, not a private class next to it.
    'class Helper {} export class NoteFindTool { serializeResult(): string { return x; } }',
  ],
  invalid: [
    ...[
      'export class NoteFindTool implements IMcpTool { execute(): void {} }',
      'export default class NoteFindTool {}',
      'class NoteFindTool {} export { NoteFindTool };',
      'export class NoteFindTool { static serializeResult(): string { return x; } }',
      'export class NoteFindTool { serializeResult?: () => string; }',
    ].map((code) => ({ code, errors: [{ messageId: 'missing' as const }] })),
  ],
});
