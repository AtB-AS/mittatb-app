import {startToken} from '../start-token';
import {AbtMobileClient} from '../mobileTokenClient';
import {storage} from '@atb/modules/storage';

jest.mock('@bugsnag/react-native', () => ({leaveBreadcrumb: jest.fn()}));

jest.mock('@atb/modules/storage', () => ({
  storage: {get: jest.fn(), set: jest.fn()},
}));

jest.mock('../mobileTokenClient', () => ({
  AbtMobileClient: {start: jest.fn(), login: jest.fn(), logout: jest.fn()},
  CONTEXT_ID: 'main',
}));

jest.mock('@atb/utils/bugsnag-utils', () => ({
  logToBugsnag: jest.fn(),
  errorToMetadata: jest.fn(),
}));

const getStorage = storage.get as jest.Mock;
const setStorage = storage.set as jest.Mock;
const start = AbtMobileClient.start as jest.Mock;
const login = AbtMobileClient.login as jest.Mock;
const logout = AbtMobileClient.logout as jest.Mock;

describe('startToken', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    start.mockResolvedValue(undefined);
    login.mockResolvedValue(undefined);
    logout.mockResolvedValue(undefined);
  });

  it('starts the stored token for the same user', async () => {
    getStorage.mockResolvedValue('user-a');

    expect(await startToken('user-a')).toBe(true);
    expect(start).toHaveBeenCalledWith('main');
    expect(login).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
  });

  it('logs in for another user', async () => {
    getStorage.mockResolvedValue('user-a');

    expect(await startToken('user-b')).toBe(true);
    expect(login).toHaveBeenCalledWith('main');
    expect(start).not.toHaveBeenCalled();
  });

  it('clears the previous user token before logging in', async () => {
    // A failed login keeps the current token, which must not be shown to
    // another user
    getStorage.mockResolvedValue('user-a');
    await startToken('user-b');

    expect(logout).toHaveBeenCalledWith('main');
    expect(logout.mock.invocationCallOrder[0]).toBeLessThan(
      login.mock.invocationCallOrder[0],
    );
  });

  it('saves the user after logging in', async () => {
    getStorage.mockResolvedValue('user-a');
    await startToken('user-b');

    expect(setStorage).toHaveBeenCalledWith(
      '@ATB_last_mobile_token_user',
      'user-b',
    );
  });

  it('fails when the SDK rejects', async () => {
    getStorage.mockResolvedValue('user-a');
    start.mockRejectedValue(new Error('native error'));

    expect(await startToken('user-a')).toBe(false);
  });

  it('fails when the storage throws', async () => {
    getStorage.mockRejectedValue(new Error('storage error'));

    expect(await startToken('user-a')).toBe(false);
  });
});
