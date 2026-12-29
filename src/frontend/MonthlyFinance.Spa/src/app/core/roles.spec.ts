import { describe, expect, it } from 'vitest';
import { Roles } from './roles';

describe('roles', () => {
  it('uses the same names as the api', () => {
    expect(Roles.User).toBe('User');
    expect(Roles.Administrator).toBe('Administrator');
  });
});
