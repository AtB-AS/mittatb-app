import {
  getHasInspectionRight,
  getMobileTokenStatus,
} from '../get-mobile-token-status';

type Args = Parameters<typeof getMobileTokenStatus>[0];

const now = new Date('2026-12-18T12:00:00Z').getTime();
/** A token that is still valid */
const validityEnd = new Date(now + 60 * 60 * 1000);

/** A started token with the inspection right, confirmed by the list */
const inspectable: Args = {
  lifecycleStatus: 'done',
  tokenDetails: {hasInspectionRight: true, validityEnd},
  now,
  hasError: false,
  tokenListStatus: 'success',
  thisDeviceRemoteToken: {isInspectable: true},
  allTokenInspectable: undefined,
  enableFallback: true,
  useStaticQr: false,
};

const status = (args: Partial<Args>) =>
  getMobileTokenStatus({...inspectable, ...args});

describe('getHasInspectionRight', () => {
  const withoutRight = {hasInspectionRight: false, validityEnd};
  const noOverride = {allTokenInspectable: undefined};

  it("prefers this device's token in the list over the token details", () => {
    expect(
      getHasInspectionRight({
        ...noOverride,
        tokenDetails: withoutRight,
        thisDeviceRemoteToken: {isInspectable: true},
      }),
    ).toBe(true);
  });

  it('uses the token details when the list has no token for this device, e.g. offline', () => {
    expect(
      getHasInspectionRight({
        ...noOverride,
        tokenDetails: withoutRight,
        thisDeviceRemoteToken: undefined,
      }),
    ).toBe(false);
  });

  it('uses the debug override when the list has no token for this device', () => {
    expect(
      getHasInspectionRight({
        tokenDetails: withoutRight,
        thisDeviceRemoteToken: undefined,
        allTokenInspectable: true,
      }),
    ).toBe(true);
  });

  it('is unknown without a token', () => {
    expect(
      getHasInspectionRight({
        ...noOverride,
        tokenDetails: null,
        thisDeviceRemoteToken: undefined,
      }),
    ).toBeUndefined();
  });
});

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
        tokenDetails: {hasInspectionRight: true, validityEnd},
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
        tokenDetails: {hasInspectionRight: false, validityEnd},
        tokenListStatus: 'pending',
        thisDeviceRemoteToken: undefined,
      }),
    ).toBe('loading');
  });

  it('never falls back without the local inspection right when the list failed, e.g. offline', () => {
    expect(
      status({
        tokenDetails: {hasInspectionRight: false, validityEnd},
        tokenListStatus: 'error',
        thisDeviceRemoteToken: undefined,
      }),
    ).toBe('success-not-inspectable');
  });

  it('uses the inspection right the list gives, without the local inspection right', () => {
    expect(
      status({tokenDetails: {hasInspectionRight: false, validityEnd}}),
    ).toBe('success-and-inspectable');
  });

  it('uses the debug override when the list has no token for this device', () => {
    for (const tokenListStatus of ['pending', 'error', 'success'] as const) {
      expect(
        status({
          tokenDetails: {hasInspectionRight: false, validityEnd},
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

  describe('with an expired token, as renewing it failed', () => {
    const expired = {hasInspectionRight: true, validityEnd: new Date(now)};

    it('falls back instead of showing its barcode, whatever the list says', () => {
      for (const tokenListStatus of ['pending', 'error', 'success'] as const) {
        expect(status({tokenDetails: expired, tokenListStatus})).toBe(
          'fallback',
        );
        expect(
          status({
            tokenDetails: expired,
            tokenListStatus,
            thisDeviceRemoteToken: undefined,
          }),
        ).toBe('fallback');
      }
    });

    it('never falls back without the inspection right', () => {
      expect(
        status({
          tokenDetails: {...expired, hasInspectionRight: false},
          thisDeviceRemoteToken: {isInspectable: false},
        }),
      ).toBe('success-not-inspectable');
      // Offline, with only the local inspection right
      expect(
        status({
          tokenDetails: {...expired, hasInspectionRight: false},
          tokenListStatus: 'error',
          thisDeviceRemoteToken: undefined,
        }),
      ).toBe('success-not-inspectable');
    });

    it('shows the error when the fallback is turned off', () => {
      expect(status({tokenDetails: expired, enableFallback: false})).toBe(
        'error',
      );
    });

    it('is valid until the moment it ends', () => {
      expect(
        status({
          tokenDetails: {...expired, validityEnd: new Date(now + 1)},
        }),
      ).toBe('success-and-inspectable');
    });
  });
});
