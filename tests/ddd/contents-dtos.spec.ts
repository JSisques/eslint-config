import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { ddd } from '../../src/ddd.js';
import { lintText } from '../helpers/lint.js';

const ROOT = fileURLToPath(new URL('../fixtures/ddd/contents/', import.meta.url));
const COMPOSITION = 'project-structure/file-composition';

const lint = async (file: string, code: string, severity: 'error' | 'warn' = 'error') => {
  const layout = file.startsWith('src/transport/') ? 'library' : 'application';
  return (await lintText(ddd({ layout, drivingLayer: 'transport', root: ROOT, severity }), code, file, ROOT))
    .filter((message) => message.ruleId === COMPOSITION)
    .map((message) => message.severity);
};

const RESPONSE = `@ObjectType()
export class NoteGraphqlResponseDto {
  @Field(() => String)
  readonly id: string;
}
`;

describe.each(['src/contexts/notes', 'src/shared', 'src'])('DTO files in %s (DDD-20)', (base) => {
  const response = `${base}/transport/graphql/dtos/note-graphql-response/note-graphql.response.dto.ts`;
  const request = `${base}/transport/rest/dtos/note-create-rest-request/note-create-rest.request.dto.ts`;

  it.each([
    ['a response class', response, RESPONSE],
    ['a request class', request, 'export class NoteCreateRestRequestDto {\n  readonly title: string;\n}\n'],
    [
      'a request schema',
      request,
      "import { z } from 'zod';\nexport const noteCreateRestRequestSchema = z.object({ title: z.string().refine((title) => title !== '') });\n",
    ],
    [
      'an MCP response',
      `${base}/transport/mcp/dtos/note-mcp-response/note-mcp.response.dto.ts`,
      'export class NoteMcpResponseDto {\n  readonly id: string;\n}\n',
    ],
  ])('accepts %s', async (_case, file, code) => {
    expect(await lint(file, code)).toEqual([]);
  });

  it.each([
    ['a second DTO', response, `${RESPONSE}export class NotePageGraphqlResponseDto {}\n`],
    ['a response with another name', response, 'export class NoteResponseDto {}\n'],
    ['a response schema', response, 'export const noteGraphqlResponseSchema = z.object({});\n'],
    ['a response interface', response, 'export interface NoteGraphqlResponseDto {}\n'],
    ['an exported helper function', response, `${RESPONSE}export function toDto(): void {}\n`],
    ['a private helper function', response, `${RESPONSE}function toDto(): void {}\n`],
    ['a request with another name', request, 'export class CreateNoteRequestDto {}\n'],
    ['a request schema with another name', request, 'export const noteSchema = z.object({});\n'],
    [
      'a request class next to its schema',
      request,
      'export const noteCreateRestRequestSchema = z.object({});\nexport class NoteCreateRestRequestDto {}\n',
    ],
    [
      'a type next to the schema',
      request,
      'export const noteCreateRestRequestSchema = z.object({});\nexport type NoteCreate = string;\n',
    ],
  ])('reports %s with the configured severity', async (_case, file, code) => {
    const severities = await lint(file, code);
    expect(severities).toContain(2);
    expect(await lint(file, code, 'warn')).toEqual(severities.map(() => 1));
  });
});
