import { describe, expect, it } from 'vitest';

import base from '../src/index.js';

describe('package entry point', () => {
  it('exports a flat config array', () => {
    expect(Array.isArray(base)).toBe(true);
  });
});
