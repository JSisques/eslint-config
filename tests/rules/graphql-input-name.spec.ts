import { graphqlInputName } from '../../src/rules/graphql-input-name.js';
import { ruleTester } from './setup.js';

const input = (decorator: string, name = 'note-create') => ({
  filename: `/src/contexts/notes/transport/graphql/dtos/${name}-graphql-request/${name}-graphql.request.dto.ts`,
  code: `${decorator}\nexport class RequestDto {}`,
});
const errors = [{ messageId: 'name' as const, data: { expected: 'NoteCreateInput' } }];

ruleTester.run('graphql-input-name (DDD-19)', graphqlInputName, {
  valid: [
    input('@InputType("NoteCreateInput")'),
    input('@InputType("NoteCreateInput", { description: "A note" })'),
    input('@InputType("OrderLineFindByIdInput")', 'order-line-find-by-id'),
    input('@ArgsType()'),
  ],
  invalid: [
    { ...input('@InputType("CreateNoteInput")'), errors },
    { ...input('@InputType(INPUT_NAME)'), errors },
    { ...input('@InputType()'), errors },
    { ...input('@InputType({ description: "A note" })'), errors },
  ],
});
