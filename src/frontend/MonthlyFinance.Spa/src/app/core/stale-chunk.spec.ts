import { describe, expect, it } from 'vitest';
import { isStaleChunkError } from './stale-chunk';

describe('stale-chunk', () => {
  it('recognizes the browser messages for a missing lazy chunk', () => {
    expect(isStaleChunkError(new TypeError('Failed to fetch dynamically imported module: http://localhost/app/chunk-ABC.js'))).toBe(true);
    expect(isStaleChunkError(new Error('error loading dynamically imported module: x.js'))).toBe(true);
    expect(isStaleChunkError(new TypeError('Importing a module script failed.'))).toBe(true);
  });

  it('ignores other errors', () => {
    expect(isStaleChunkError(new Error('Cannot match any routes'))).toBe(false);
    expect(isStaleChunkError(undefined)).toBe(false);
  });
});
