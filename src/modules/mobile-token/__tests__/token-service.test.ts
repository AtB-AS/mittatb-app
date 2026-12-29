import {
  RemoteTokenStateError,
  TokenDeviceAttestationVerificationFailedRemoteTokenError,
} from '@entur-private/abt-token-server-javascript-interface';
import {client} from '@atb/api/client';
import {tokenService} from '../tokenService';

jest.mock('@entur-private/react-native-abt', () => ({
  ClientNetworkError: class ClientNetworkError extends Error {},
  isEmulator: () => false,
}));

jest.mock('@atb/api/client', () => ({
  client: {get: jest.fn(), post: jest.fn(), defaults: {headers: {common: {}}}},
}));

jest.mock('react-native-device-info', () => ({getDeviceName: jest.fn()}));

jest.mock('@atb/modules/storage', () => ({storage: {get: jest.fn()}}));

jest.mock('@atb/modules/auth', () => ({getCurrentUserIdGlobal: jest.fn()}));

jest.mock('@env', () => ({API_BASE_URL: 'https://api'}), {virtual: true});

const post = client.post as jest.Mock;

const ATTESTATION_FAILED = 'TOKEN_DEVICE_ATTESTATION_VERIFICATION_FAILED';
const UNSPECIFIED = 'DEVICE_ATTESTATION_ERROR_CODE_UNSPECIFIED';

/** The error the SDK gets when token-service responds with the given error */
const getSdkError = async (kind: string, details: unknown[] | null = []) => {
  post.mockRejectedValue({
    http: {code: 400, message: 'Bad Request'},
    kind,
    message: 'Error from token-service',
    details,
  });
  return tokenService
    .activateNewMobileToken({
      pendingTokenId: 'token-1',
      activationDetails: {type: 'type', data: 'data'},
      correlationId: 'trace-id',
    } as unknown as Parameters<typeof tokenService.activateNewMobileToken>[0])
    .then(
      () => {
        throw new Error('Expected the call to fail');
      },
      (error: RemoteTokenStateError) => error,
    );
};

describe('tokenService errors', () => {
  beforeEach(() => jest.clearAllMocks());

  // Native only accepts strings and numbers, other values crash the app
  it.each([
    'TOKEN_NOT_FOUND',
    'TOKEN_MUST_BE_REPLACED',
    'TOKEN_MUST_BE_RENEWED',
    'TOKEN_HAS_BEEN_RENEWED',
    'TOKEN_ENCODING_INVALID',
    'TOKEN_PERMISSION_DENIED',
    'TOKEN_STATE_CHANGE_ILLEGAL',
    'TOKEN_SECURITY_LEVEL_INSUFFICIENT',
    ATTESTATION_FAILED,
    'TOKEN_REATTESTATION_REQUIRED',
    'TOKEN_ENCODING_CLOCK_SKEW',
  ])('only has string and number values for %s', async (kind) => {
    for (const details of [[], null, [{}]]) {
      const error = await getSdkError(kind, details);

      expect(error).toBeInstanceOf(RemoteTokenStateError);
      const json = error.toJSON();
      expect(json.errorName).toEqual(expect.any(String));
      Object.values(json).forEach((value) =>
        expect(['string', 'number']).toContain(typeof value),
      );
    }
  });

  it('keeps the reattestation data', async () => {
    const error = await getSdkError('TOKEN_REATTESTATION_REQUIRED', [
      {reattestation_data: 'abc'},
    ]);

    expect(error.toJSON()).toStrictEqual({
      errorName: 'TokenReattestationRemoteTokenStateError',
      reattestationData: 'abc',
    });
  });

  it('keeps the clock skew values, also when they are 0', async () => {
    const error = await getSdkError('TOKEN_ENCODING_CLOCK_SKEW', [
      {timestamp: 1797952957048, duration: 0},
    ]);

    expect(error.toJSON()).toStrictEqual({
      errorName: 'TokenEncodingClockSkewRemoteTokenStateError',
      timestamp: 1797952957048,
      duration: 0,
    });
  });

  it.each([
    [
      'the code from token-service',
      [{error_code: 'DEVICE_ATTESTATION_ERROR_CODE_FORMAT_INVALID'}],
      'DEVICE_ATTESTATION_ERROR_CODE_FORMAT_INVALID',
    ],
    ['unspecified when the code is missing', [], UNSPECIFIED],
    [
      'unspecified when the SDK does not know the code',
      [{error_code: 'KEY_ATTESTATION_ERROR'}],
      UNSPECIFIED,
    ],
  ])('attestation error has %s', async (_, details, code) => {
    const error = await getSdkError(ATTESTATION_FAILED, details);

    expect(error).toBeInstanceOf(
      TokenDeviceAttestationVerificationFailedRemoteTokenError,
    );
    expect(error.toJSON()).toStrictEqual({
      errorName: 'TokenDeviceAttestationVerificationFailedRemoteTokenError',
      code,
    });
  });
});
