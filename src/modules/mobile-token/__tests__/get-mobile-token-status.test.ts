import {getMobileTokenStatus} from '../get-mobile-token-status';

type Args = Parameters<typeof getMobileTokenStatus>[0];

/** A started token with the inspection right, confirmed by the list */
const inspectable: Args = {
  lifecycleStatus: 'done',
  tokenDetails: {hasInspectionRight: true},
  hasError: false,
  tokenListStatus: 'success',
  thisDeviceRemoteToken: {isInspectable: true},
  allTokenInspectable: undefined,
  enableFallback: true,
  useStaticQr: false,
};

const status = (args: Partial<Args>) =>
  getMobileTokenStatus({...inspectable, ...args});

describe('getMobileTokenStatus', () => {
  it('is loading while the SDK has not started, also while auth is not ready', () => {
    expect(status({lifecycleStatus: 'pending'})).toBe('loading');
  });

  it('is loading while the token details have not arrived', () => {
    expect(status({tokenDetails: null})).toBe('loading');
  });

  it('falls back when the SDK has no token and reports an error', () => {
    expect(status({tokenDetails: null, hasError: true})).toBe('fallback');
    expect(
      status({tokenDetails: null, hasError: true, enableFallback: false}),
    ).toBe('error');
  });

  it("uses this device's token in the list", () => {
    expect(status({})).toBe('success-and-inspectable');
    expect(
      status({
        tokenDetails: {hasInspectionRight: true},
        thisDeviceRemoteToken: {isInspectable: false},
      }),
    ).toBe('success-not-inspectable');
  });

  it('shows the static QR code for an inspectable token when configured', () => {
    expect(status({useStaticQr: true})).toBe('staticQr');
  });

  it('is loading while a token missing from the list is replaced', () => {
    expect(status({thisDeviceRemoteToken: undefined})).toBe('loading');
  });

  it('uses the local inspection right until the list has answered', () => {
    for (const tokenListStatus of ['pending', 'error'] as const) {
      expect(status({tokenListStatus, thisDeviceRemoteToken: undefined})).toBe(
        'success-and-inspectable',
      );
    }
  });

  it('waits for the list without the local inspection right, as the list can give it', () => {
    expect(
      status({
        tokenDetails: {hasInspectionRight: false},
        tokenListStatus: 'pending',
        thisDeviceRemoteToken: undefined,
      }),
    ).toBe('loading');
  });

  it('falls back when the list failed without the local inspection right', () => {
    expect(
      status({
        tokenDetails: {hasInspectionRight: false},
        tokenListStatus: 'error',
        thisDeviceRemoteToken: undefined,
      }),
    ).toBe('fallback');
  });

  it('uses the debug override when the list has no token for this device', () => {
    for (const tokenListStatus of ['pending', 'error', 'success'] as const) {
      expect(
        status({
          tokenDetails: {hasInspectionRight: false},
          tokenListStatus,
          thisDeviceRemoteToken: undefined,
          allTokenInspectable: true,
        }),
      ).toBe('success-and-inspectable');
      expect(
        status({
          tokenListStatus,
          thisDeviceRemoteToken: undefined,
          allTokenInspectable: false,
        }),
      ).toBe('success-not-inspectable');
    }
  });
});
