import { describe, expect, it } from 'vitest';

import astro from '../src/astro.js';
import base from '../src/index.js';
import nestjs from '../src/nestjs.js';
import nextjs from '../src/nextjs.js';
import react from '../src/react.js';

describe('package entry point', () => {
  it.each([
    ['base', base],
    ['nestjs', nestjs],
    ['react', react],
    ['nextjs', nextjs],
    ['astro', astro],
  ])('exports %s as a factory returning a flat config array', (_name, factory) => {
    expect(typeof factory).toBe('function');
    expect(Array.isArray(factory())).toBe(true);
  });
});
