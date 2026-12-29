import { describe, expect, it } from 'vitest';
import { progressLevel } from './progress-rules';

describe('progress-rules', () => {
  it('is low below 35 percent', () => {
    expect(progressLevel(0)).toBe('low');
    expect(progressLevel(34.9)).toBe('low');
  });

  it('is medium from 35 up to 75 percent', () => {
    expect(progressLevel(35)).toBe('medium');
    expect(progressLevel(74)).toBe('medium');
  });

  it('is high from 75 percent', () => {
    expect(progressLevel(75)).toBe('high');
    expect(progressLevel(100)).toBe('high');
  });
});
