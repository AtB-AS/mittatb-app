import {renderHook} from '@testing-library/react-native';
import {AbtMobileClient} from '../mobileTokenClient';
import {useAutomaticTokenReset} from '../use-automatic-token-reset';

jest.mock('../mobileTokenClient', () => ({
  AbtMobileClient: {login: jest.fn()},
  CONTEXT_ID: 'main',
}));

jest.mock('@atb/utils/bugsnag-utils', () => ({
  logToBugsnag: jest.fn(),
  errorToMetadata: jest.fn(),
}));

const login = AbtMobileClient.login as jest.Mock;

type Props = {
  enabled: boolean;
  isMissingFromTokenList: boolean;
  tokenId: string | undefined;
};

const render = (props: Props) =>
  renderHook((p: Props) => useAutomaticTokenReset(p), {initialProps: props});

describe('useAutomaticTokenReset', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    login.mockResolvedValue(undefined);
  });

  it('resets the token once when it is missing from the list', () => {
    const hook = render({
      enabled: true,
      isMissingFromTokenList: true,
      tokenId: 'token-1',
    });
    hook.rerender({
      enabled: true,
      isMissingFromTokenList: true,
      tokenId: 'token-1',
    });
    expect(login).toHaveBeenCalledTimes(1);
  });

  it('does not reset the token when it is in the list', () => {
    render({enabled: true, isMissingFromTokenList: false, tokenId: 'token-1'});
    expect(login).not.toHaveBeenCalled();
  });

  it('does not reset the token while disabled', () => {
    render({enabled: false, isMissingFromTokenList: true, tokenId: 'token-1'});
    expect(login).not.toHaveBeenCalled();
  });

  it('stops after 3 resets in a session', () => {
    const hook = render({
      enabled: true,
      isMissingFromTokenList: true,
      tokenId: 'token-1',
    });
    // Each reset gives a new token, which the list keeps leaving out
    for (const tokenId of ['token-2', 'token-3', 'token-4', 'token-5']) {
      hook.rerender({enabled: true, isMissingFromTokenList: true, tokenId});
    }
    expect(login).toHaveBeenCalledTimes(3);
  });
});
