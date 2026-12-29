import {act, renderHook} from '@testing-library/react-native';
import {useNetInfo} from '@react-native-community/netinfo';
import {useIsNoInternetBannerVisible} from '../use-is-no-internet-banner-visible';

jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: jest.fn(),
}));

let mockIsNoInternetBannerEnabled = true;
jest.mock('@atb/modules/feature-toggles', () => ({
  useFeatureTogglesContext: () => ({
    isNoInternetBannerEnabled: mockIsNoInternetBannerEnabled,
  }),
}));

type NetState = {
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
};

const ONLINE: NetState = {isConnected: true, isInternetReachable: true};
const NO_NETWORK: NetState = {isConnected: false, isInternetReachable: false};
const NOT_REACHABLE: NetState = {isConnected: true, isInternetReachable: false};
const UNKNOWN: NetState = {isConnected: true, isInternetReachable: null};

const setNetState = (state: NetState) =>
  (useNetInfo as jest.Mock).mockReturnValue(state);

describe('useIsNoInternetBannerVisible', () => {
  beforeAll(() => jest.useFakeTimers());
  beforeEach(() => {
    jest.clearAllTimers();
    mockIsNoInternetBannerEnabled = true;
    setNetState(ONLINE);
  });
  afterAll(() => jest.useRealTimers());

  it('Should not show when online', () => {
    const hook = renderHook(() => useIsNoInternetBannerVisible());
    act(() => jest.advanceTimersByTime(30_000));
    expect(hook.result.current).toBe(false);
  });

  it('Should show after 20 seconds without network', () => {
    setNetState(NO_NETWORK);
    const hook = renderHook(() => useIsNoInternetBannerVisible());

    act(() => jest.advanceTimersByTime(19_900));
    expect(hook.result.current).toBe(false);
    act(() => jest.advanceTimersByTime(200));
    expect(hook.result.current).toBe(true);
  });

  it('Should show after 20 seconds when connected but internet is not reachable', () => {
    setNetState(NOT_REACHABLE);
    const hook = renderHook(() => useIsNoInternetBannerVisible());

    act(() => jest.advanceTimersByTime(20_100));
    expect(hook.result.current).toBe(true);
  });

  it('Should treat unknown reachability as online', () => {
    setNetState(UNKNOWN);
    const hook = renderHook(() => useIsNoInternetBannerVisible());

    act(() => jest.advanceTimersByTime(30_000));
    expect(hook.result.current).toBe(false);
  });

  it('Should hide immediately when the connection is back', () => {
    setNetState(NO_NETWORK);
    const hook = renderHook(() => useIsNoInternetBannerVisible());
    act(() => jest.advanceTimersByTime(20_100));
    expect(hook.result.current).toBe(true);

    setNetState(ONLINE);
    hook.rerender({});
    expect(hook.result.current).toBe(false);
  });

  it('Should restart the 20 second wait when the connection flickers', () => {
    setNetState(NO_NETWORK);
    const hook = renderHook(() => useIsNoInternetBannerVisible());
    act(() => jest.advanceTimersByTime(15_000));

    setNetState(ONLINE);
    hook.rerender({});
    setNetState(NO_NETWORK);
    hook.rerender({});

    act(() => jest.advanceTimersByTime(15_000));
    expect(hook.result.current).toBe(false);
    act(() => jest.advanceTimersByTime(5_100));
    expect(hook.result.current).toBe(true);
  });

  it('Should never show when the feature toggle is disabled', () => {
    mockIsNoInternetBannerEnabled = false;
    setNetState(NO_NETWORK);
    const hook = renderHook(() => useIsNoInternetBannerVisible());

    act(() => jest.advanceTimersByTime(30_000));
    expect(hook.result.current).toBe(false);
  });
});
