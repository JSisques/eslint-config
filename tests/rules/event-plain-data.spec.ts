import { eventPlainData } from '../../src/rules/event-plain-data.js';
import { ruleTester } from './setup.js';

const errors = [{ messageId: 'valueObject' as const }];

ruleTester.run('event-plain-data (DDD-36)', eventPlainData, {
  valid: [
    "import { DomainEvent, generateEventMetadata } from '@jsisques/ddd-kit/domain';",
    "import type { INotePrimitives } from '@/contexts/notes/domain/primitives/note/note.primitives';",
  ],
  invalid: [
    { code: "import { NoteTitle } from '@/contexts/notes/domain/value-objects/note-title/note-title.vo';", errors },
    { code: "import type { NoteTitle } from '../../value-objects/note-title/note-title.vo';", errors },
    { code: "import { NoteTitle } from '../../value-objects/note-title/note-title.vo.js';", errors },
    { code: "import { DateValueObject } from '@jsisques/ddd-kit/domain';", errors },
    { code: "import { DateValueObject as D } from '@jsisques/ddd-kit/domain';", errors },
  ],
});
