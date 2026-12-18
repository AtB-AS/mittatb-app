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
 * The mobile token status shown to the user, before the loading timeout.
 *
 * Whether this device has the inspection right: the token list can grant or
 * move it before the SDK's token details know about it, so the list is
 * preferred when it has answered.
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
  // The SDK renews an expired token, so it is only still expired when renewing
  // failed. Its barcode would not pass inspection.
  if (now >= tokenDetails.validityEnd.getTime()) return unknown;

  if (thisDeviceRemoteToken) {
    return thisDeviceRemoteToken.isInspectable
      ? inspectable
      : 'success-not-inspectable';
  }
  if (allTokenInspectable !== undefined) {
    return allTokenInspectable ? inspectable : 'success-not-inspectable';
  }
  // Missing from the list: the token was probably removed on the server and
  // is being replaced. If no new token comes, the loading timeout falls back.
  if (tokenListStatus === 'success') return 'loading';
  if (tokenDetails.hasInspectionRight) return inspectable;
  // The list can give this device the inspection right
  return tokenListStatus === 'pending' ? 'loading' : unknown;
};

export const getFallbackStatus = (useStaticQr: boolean): MobileTokenStatus =>
  useStaticQr ? 'staticQr' : 'fallback';
