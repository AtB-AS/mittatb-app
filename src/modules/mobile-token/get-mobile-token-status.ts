import {QueryStatus} from '@tanstack/react-query';
import {MobileTokenStatus} from './types';
import {LifecycleStatus} from './use-token-lifecycle';

type Args = {
  lifecycleStatus: LifecycleStatus;
  tokenDetails: {hasInspectionRight: boolean; validityEnd: Date} | null;
  /** Current server time, in milliseconds */
  now: number;
  /** Starting the SDK failed, or the SDK reports an error */
  hasError: boolean;
  tokenListStatus: QueryStatus;
  /** This device's token in the token list, if the list has it */
  thisDeviceRemoteToken: {isInspectable: boolean} | undefined;
  /** Debug override for the inspection right */
  allTokenInspectable: boolean | undefined;
  /** Remote config `enable_token_fallback` */
  enableFallback: boolean;
  /** Remote config `use_trygg_overgang_qr_code` */
  useStaticQr: boolean;
};

/**
 * Whether this device has the inspection right, if known. The token list can
 * grant or move it before the SDK's token details know about it, so the list
 * is preferred when it has this device's token. Otherwise, for example
 * offline, the token details are used.
 */
export const getHasInspectionRight = ({
  tokenDetails,
  thisDeviceRemoteToken,
  allTokenInspectable,
}: Pick<
  Args,
  'tokenDetails' | 'thisDeviceRemoteToken' | 'allTokenInspectable'
>): boolean | undefined =>
  thisDeviceRemoteToken?.isInspectable ??
  allTokenInspectable ??
  tokenDetails?.hasInspectionRight;

/**
 * The mobile token status shown to the user, before the loading timeout.
 */
export const getMobileTokenStatus = ({
  lifecycleStatus,
  tokenDetails,
  now,
  hasError,
  tokenListStatus,
  thisDeviceRemoteToken,
  allTokenInspectable,
  enableFallback,
  useStaticQr,
}: Args): MobileTokenStatus => {
  const fallbackStatus = getFallbackStatus(useStaticQr);
  const unknown = enableFallback ? fallbackStatus : 'error';
  const inspectable = useStaticQr ? 'staticQr' : 'success-and-inspectable';

  if (lifecycleStatus !== 'done') return 'loading';
  // The token details may arrive shortly after `start` resolves
  if (!tokenDetails) return hasError ? unknown : 'loading';

  const hasInspectionRight = getHasInspectionRight({
    tokenDetails,
    thisDeviceRemoteToken,
    allTokenInspectable,
  });
  // Never show a barcode without the inspection right, not even the fallback.
  // Otherwise a phone without it, e.g. started offline, could be used alongside
  // the one that has it. A list that is still loading can give the right
  // that the token details lack; if it never answers, the loading timeout
  // shows the phone as not inspectable.
  if (!hasInspectionRight) {
    const canListGiveRight =
      tokenListStatus === 'pending' && allTokenInspectable === undefined;
    return canListGiveRight ? 'loading' : 'success-not-inspectable';
  }

  // The SDK renews an expired token, so it is only still expired when renewing
  // failed. Its barcode would not pass inspection.
  if (now >= tokenDetails.validityEnd.getTime()) return unknown;
  // Missing from the list: the token was probably removed on the server and
  // is being replaced. If no new token comes, the loading timeout falls back.
  const isMissingFromList =
    tokenListStatus === 'success' &&
    !thisDeviceRemoteToken &&
    allTokenInspectable === undefined;
  if (isMissingFromList) return 'loading';
  return inspectable;
};

export const getFallbackStatus = (useStaticQr: boolean): MobileTokenStatus =>
  useStaticQr ? 'staticQr' : 'fallback';
