import { transportResponseDto } from '../../src/rules/transport-response-dto.js';
import { ruleTester } from './setup.js';

const route = (returnType: string, decorator = '@Get()') =>
  `import { All, Delete, Get, HttpCode, Patch, Post, Put, StreamableFile } from '@nestjs/common';
export class NoteController { ${decorator} find()${returnType} { return x; } }`;

ruleTester.run('transport-response-dto (NEST-3)', transportResponseDto, {
  valid: [
    ...[
      'NoteRestResponseDto',
      'NoteRestResponseDto[]',
      'readonly NoteRestResponseDto[]',
      'Array<NoteRestResponseDto>',
      'ReadonlyArray<NoteRestResponseDto>',
      'void',
      'StreamableFile',
      'Promise<NoteRestResponseDto>',
      'Promise<NoteRestResponseDto[]>',
      'Promise<void>',
      'Promise<StreamableFile>',
      'Observable<NoteRestResponseDto>',
      'Promise<Observable<NoteRestResponseDto>>',
    ].map((type) => route(`: ${type}`)),
    // Not a route.
    route('', ''),
    route(': NoteViewModel', 'private'),
    route(': NoteViewModel', '@HttpCode(200)'),
    // `Get` is not the decorator of NestJS.
    "import { Get } from './get.decorator'; export class NoteController { @Get() find() { return x; } }",
  ],
  invalid: [
    ...['@Get()', "@Post('a')", '@Put()', '@Patch()', '@Delete()', '@All()', '@HttpCode(200) @Get()'].map((decorator) => ({
      code: route('', decorator),
      errors: [{ messageId: 'missingAnnotation' as const }],
    })),
    {
      code: "import { Get as Route } from '@nestjs/common'; export class NoteController { @Route() find() { return x; } }",
      errors: [{ messageId: 'missingAnnotation' }],
    },
    ...[
      'NoteViewModel',
      'Promise<NoteViewModel>',
      'Promise<NoteViewModel[]>',
      'Promise<PaginatedResult<NoteViewModel>>',
      'Promise<INoteCreateResult>',
      'NoteGraphqlResponseDto',
      'any',
      'Promise<any>',
      'unknown',
      'Promise<unknown>',
      'Promise',
      'string',
      'void[]',
      'StreamableFile[]',
      'NoteRestResponseDto | NoteViewModel',
    ].map((type) => ({ code: route(`: ${type}`), errors: [{ messageId: 'notResponseDto' as const }] })),
  ],
});
