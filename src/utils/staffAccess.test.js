import { hasStaffAccess } from './staffAccess';

describe('hasStaffAccess', () => {
  it('denies missing profiles', () => {
    expect(hasStaffAccess(null)).toBe(false);
    expect(hasStaffAccess(undefined)).toBe(false);
  });

  it('allows admin and developer flags', () => {
    expect(hasStaffAccess({ isAdmin: true })).toBe(true);
    expect(hasStaffAccess({ isDeveloper: true })).toBe(true);
  });

  it('allows admin and developer role strings', () => {
    expect(hasStaffAccess({ role: 'admin' })).toBe(true);
    expect(hasStaffAccess({ role: 'developer' })).toBe(true);
  });

  it('denies customers and unknown roles', () => {
    expect(hasStaffAccess({})).toBe(false);
    expect(hasStaffAccess({ role: 'user' })).toBe(false);
    expect(hasStaffAccess({ role: 'Admin' })).toBe(false);
    expect(hasStaffAccess({ isAdmin: false, isDeveloper: false })).toBe(false);
  });
});
