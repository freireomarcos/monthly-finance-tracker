export const Roles = {
  User: 'User',
  Administrator: 'Administrator'
} as const;

export type Role = (typeof Roles)[keyof typeof Roles];
