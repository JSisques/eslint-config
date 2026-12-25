import { basename } from 'node:path';

/** Words of the file, suffix included: `note-read.repository.ts` → `note`, `read`, `repository`. */
export function fileWords(filename: string): string[] {
  return basename(filename, '.ts').split(/[-.]/);
}

/** `NoteReadRepository`. */
export function pascalCase(words: string[]): string {
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('');
}
