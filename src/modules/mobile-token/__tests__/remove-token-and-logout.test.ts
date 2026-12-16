import {removeTokenAndLogout} from '../remove-token-and-logout';
import {AbtMobileClient} from '../mobileTokenClient';
import {tokenService} from '../tokenService';
import {clearAttestationRequirement} from '../attestation-requirement';
import {notifyBugsnag} from '@atb/utils/bugsnag-utils';

// The uuid package is ESM only, which Jest doesn't transform here
jest.mock('uuid', () => ({v4: () => 'trace-id'}));

jest.mock('../mobileTokenClient', () => ({
  AbtMobileClient: {logout: jest.fn()},
  CONTEXT_ID: 'main',
}));

jest.mock('../tokenService', () => ({
  tokenService: {removeToken: jest.fn()},
}));

jest.mock('../attestation-requirement', () => ({
  clearAttestationRequirement: jest.fn(),
}));

jest.mock('@atb/utils/bugsnag-utils', () => ({
  notifyBugsnag: jest.fn(),
  logToBugsnag: jest.fn(),
  errorToMetadata: jest.fn(),
}));

const logout = AbtMobileClient.logout as jest.Mock;
const removeToken = tokenService.removeToken as jest.Mock;

describe('removeTokenAndLogout', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    removeToken.mockResolvedValue(undefined);
    logout.mockResolvedValue(undefined);
  });

  it('removes the token and logs out of the SDK', async () => {
    await removeTokenAndLogout({tokenId: 'token-1', description: 'test'});

    expect(removeToken).toHaveBeenCalledWith('token-1', 'trace-id');
    expect(clearAttestationRequirement).toHaveBeenCalled();
    expect(logout).toHaveBeenCalledWith('main');
  });

  it('only logs out when there is no token', async () => {
    await removeTokenAndLogout({tokenId: undefined, description: 'test'});

    expect(removeToken).not.toHaveBeenCalled();
    expect(logout).toHaveBeenCalled();
  });

  it('still logs out when removing the token fails', async () => {
    removeToken.mockRejectedValue(new Error('offline'));
    await removeTokenAndLogout({tokenId: 'token-1', description: 'test'});

    expect(notifyBugsnag).toHaveBeenCalled();
    expect(logout).toHaveBeenCalled();
  });

  it('sends a failed removal to Bugsnag as an Error', async () => {
    // The API client rejects with a plain error response, not an Error
    removeToken.mockRejectedValue({kind: 'AXIOS_TIMEOUT', message: 'Timeout'});
    await removeTokenAndLogout({tokenId: 'token-1', description: 'test'});

    const [error, options] = (notifyBugsnag as jest.Mock).mock.calls[0];
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('Timeout');
    expect(options.metadata).toEqual(
      expect.objectContaining({description: 'test', kind: 'AXIOS_TIMEOUT'}),
    );
  });

  it('resolves when the SDK logout fails', async () => {
    logout.mockRejectedValue(new Error('native error'));

    await expect(
      removeTokenAndLogout({tokenId: 'token-1', description: 'test'}),
    ).resolves.toBeUndefined();
  });
});
