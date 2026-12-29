import {useNetInfo} from '@react-native-community/netinfo';
import {useFeatureTogglesContext} from '@atb/modules/feature-toggles';
import {useDelayGate} from '@atb/utils/use-delay-gate';

const OFFLINE_DELAY_MS = 20 * 1000;

/**
 * Returns true when the no-internet banner should be shown: the device has
 * been continuously offline for 20 seconds. Unknown reachability (null) is
 * treated as online. Returns false immediately when the connection is back.
 */
export const useIsNoInternetBannerVisible = (): boolean => {
  const {isNoInternetBannerEnabled} = useFeatureTogglesContext();
  const {isConnected, isInternetReachable} = useNetInfo();

  const isOffline =
    isNoInternetBannerEnabled &&
    (isConnected === false || isInternetReachable === false);

  const hasBeenOfflineLongEnough = useDelayGate(OFFLINE_DELAY_MS, isOffline);

  return isOffline && hasBeenOfflineLongEnough;
};
