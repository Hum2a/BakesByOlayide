const mockAuth = { user: null };

jest.mock('../firebase/firebase', () => ({
  auth: {
    get currentUser() {
      return mockAuth.user;
    },
  },
}));

const { staffAuthorizationHeader } = require('./staffApiAuth');

describe('staffAuthorizationHeader', () => {
  afterEach(() => {
    mockAuth.user = null;
  });

  it('refuses to call a staff route without a signed-in user', async () => {
    await expect(staffAuthorizationHeader()).rejects.toThrow('Sign in again, then retry.');
  });

  it('sends the Firebase ID token as a bearer header', async () => {
    mockAuth.user = { getIdToken: async () => 'token-123' };
    await expect(staffAuthorizationHeader()).resolves.toEqual({
      Authorization: 'Bearer token-123',
    });
  });
});
