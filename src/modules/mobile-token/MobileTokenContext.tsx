import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {useAuthContext} from '@atb/modules/auth';
import {useRemoteConfigContext} from '@atb/modules/remote-config';
import {MobileTokenStatus, Token, TokenLimitResponse} from './types';

import {v4 as uuid} from 'uuid';
import Bugsnag from '@bugsnag/react-native';
import {
  AbtErrorDetails,
  AbtTokenDetails,
  useAbtMobileClient,
} from '@entur-private/react-native-abt';
import {AbtMobileClient, CONTEXT_ID} from './mobileTokenClient';
import {MOBILE_TOKEN_QUERY_KEY} from './utils';
import {tokenService} from './tokenService';
import {QueryStatus, useQueryClient} from '@tanstack/react-query';
import {
  LIST_REMOTE_TOKENS_QUERY_KEY,
  useListRemoteTokensQuery,
} from './hooks/use-list-remote-tokens-query';
import {
  errorToMetadata,
  logToBugsnag,
  notifyBugsnag,
} from '@atb/utils/bugsnag-utils';
import {useIntercomMetadata} from '@atb/modules/chat';
import {storage} from '@atb/modules/storage';
import {getServerNowGlobal} from '@atb/modules/time';
import {useAppStateStatus} from '@atb/utils/use-app-state-status';
import {removeTokenAndLogout} from './remove-token-and-logout';
import {setAttestationRequirementReporter} from './attestation-requirement';
import {useTokenLifecycle} from './use-token-lifecycle';
import {useAutomaticTokenReset} from './use-automatic-token-reset';
import {
  getFallbackStatus,
  getHasInspectionRight,
  getMobileTokenStatus,
} from './get-mobile-token-status';

let cancelTimeoutHandler: (() => void) | undefined = undefined;

type MobileTokenContextState = {
  tokens: Token[];
  mobileTokenStatus: MobileTokenStatus;
  isInspectable: boolean;
  retry: () => void;
  clearTokenAtLogout: () => Promise<void>;
  getTokenToggleDetails: () => Promise<TokenLimitResponse | undefined>;
  refreshTokenDetails: () => Promise<void>;
  tokenDetails: AbtTokenDetails | null;
  debug: {
    errorDetails: AbtErrorDetails | null;
    remoteTokensStatus: QueryStatus;
    remoteTokenError: any;
    removeRemoteToken: (tokenId: string) => void;
    createToken: () => Promise<void>;
    wipeToken: () => Promise<void>;
    setAlwaysFallback: (alwaysFallback: boolean) => void;
    alwaysFallback: boolean;
    setAllTokenInspectable: (inspectable?: boolean) => void;
    allTokenInspectable: boolean | undefined;
  };
};

const MobileTokenContext = createContext<MobileTokenContextState | undefined>(
  undefined,
);

type Props = {
  children: React.ReactNode;
};

export const MobileTokenContextProvider = ({children}: Props) => {
  const {userId, authStatus} = useAuthContext();
  const queryClient = useQueryClient();
  const {updateMetadata} = useIntercomMetadata();
  const {tokenDetails, errorDetails} = useAbtMobileClient(CONTEXT_ID);

  const {
    token_timeout_in_seconds,
    enable_token_fallback,
    enable_token_fallback_on_timeout,
    use_trygg_overgang_qr_code,
  } = useRemoteConfigContext();

  const [isTimeout, setIsTimeout] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [alwaysFallback, setAlwaysFallback] = useState<boolean>(false);
  const [allTokenInspectable, setAllTokenInspectable] = useState<
    boolean | undefined
  >();

  const traceId = useRef<string>(uuid());

  useEffect(() => setIsLoggingOut(false), [userId]);

  const enabled = !!userId && authStatus === 'authenticated' && !isLoggingOut;

  const tokenId = tokenDetails?.tokenId;

  const {lifecycleStatus, isStartFailed} = useTokenLifecycle({
    enabled,
    userId,
    retryCount,
  });

  /**
   * Fetch the list of remote tokens, this is the list of tokens you see in the
   * token toggle screen. It can also give this device's token the inspection
   * right.
   */
  const {
    data: remoteTokens,
    status: remoteTokensStatus,
    error: remoteTokenError,
  } = useListRemoteTokensQuery(
    enabled && lifecycleStatus === 'done' && !!tokenDetails,
    tokenDetails?.tokenId,
    allTokenInspectable,
  );

  /**
   * Only signed calls through the token list can report Entur's reattestation
   * requirement to the SDK, so fetch the list again when a details call got
   * one.
   */
  useEffect(() => {
    setAttestationRequirementReporter(() =>
      queryClient.invalidateQueries({
        queryKey: [MOBILE_TOKEN_QUERY_KEY, LIST_REMOTE_TOKENS_QUERY_KEY],
      }),
    );
    return () => setAttestationRequirementReporter(undefined);
  }, [queryClient]);

  const isAttested = tokenDetails?.attested;
  const hasError = !!errorDetails;

  /**
   * Send the token statistics (success/error) to backend and Intercom, once
   * per token and status.
   */
  const tokenStatusToReport =
    lifecycleStatus !== 'done'
      ? undefined
      : tokenId
        ? isAttested
          ? 'attested'
          : 'non-attested'
        : hasError || isStartFailed
          ? 'error'
          : undefined;
  useEffect(() => {
    if (!tokenStatusToReport) return;
    const errorCorrelationId =
      tokenStatusToReport === 'error' ? traceId.current : undefined;
    updateMetadata({
      'AtB-Mobile-Token-Id': tokenId,
      'AtB-Mobile-Token-Status': tokenStatusToReport,
      'AtB-Mobile-Token-Error-Correlation-Id': errorCorrelationId,
    });
    tokenService
      .postTokenStatus(tokenId, tokenStatusToReport, errorCorrelationId)
      .catch((err) =>
        logToBugsnag('Error posting token status', errorToMetadata(err)),
      );
  }, [tokenStatusToReport, tokenId, updateMetadata]);

  /**
   * Leave a breadcrumb for SDK errors. The error itself is already reported to
   * Bugsnag by the SDK logger (see abtClientLogger).
   */
  useEffect(() => {
    if (!errorDetails) return;
    logToBugsnag(`Mobile token SDK error: ${errorDetails.message}`, {
      type: errorDetails.type,
      resolution: errorDetails.resolution,
      stack: errorDetails.stack?.join(' <- '),
      traceId: traceId.current,
    });
  }, [errorDetails]);

  const thisDeviceRemoteToken = remoteTokens?.find((t) => t.isThisDevice);

  /**
   * The list doesn't have this device's token, so it was probably removed on
   * the server. The token counts as loading while it is replaced.
   */
  const isMissingFromTokenList =
    remoteTokensStatus === 'success' && !thisDeviceRemoteToken;

  useAutomaticTokenReset({enabled, isMissingFromTokenList, tokenId});

  // Re-render when the app comes back to the foreground, so a token that
  // expired while the app was in the background is noticed, also offline
  const appState = useAppStateStatus();
  const now = getServerNowGlobal();
  const isExpired = !!tokenDetails && now >= tokenDetails.validityEnd.getTime();

  // The SDK renews an expired token when it starts, but not when the app comes
  // back to the foreground, so renew it here. If that fails, e.g. offline, it
  // is tried again the next time the app comes back.
  useEffect(() => {
    if (!enabled || lifecycleStatus !== 'done') return;
    if (appState === 'active' && isExpired) refreshTokenDetails();
  }, [enabled, lifecycleStatus, appState, isExpired]);

  const tokenStatus = getMobileTokenStatus({
    lifecycleStatus,
    tokenDetails,
    now,
    hasError: hasError || isStartFailed,
    tokenListStatus: remoteTokensStatus,
    thisDeviceRemoteToken,
    allTokenInspectable,
    enableFallback: enable_token_fallback,
    useStaticQr: use_trygg_overgang_qr_code,
  });

  const isLoading = tokenStatus === 'loading';

  useEffect(() => {
    if (isLoading) {
      cancelTimeoutHandler = timeoutHandler(() => {
        setIsTimeout(true);

        notifyBugsnag(
          new Error(
            `Token loading timed out after ${token_timeout_in_seconds} seconds`,
          ),
          {
            errorGroupHash: 'TokenLoadingTimeoutError',
            metadata: {
              description: 'Mobile token took too long to load.',
            },
          },
        );
      }, token_timeout_in_seconds);
    } else {
      cancelTimeoutHandler?.();
      setIsTimeout(false);
    }
  }, [isLoading, token_timeout_in_seconds]);

  const remoteInspectable = thisDeviceRemoteToken?.isInspectable;
  const localInspectable = tokenDetails?.hasInspectionRight;
  useEffect(() => {
    if (allTokenInspectable !== undefined) return;
    if (remoteInspectable === undefined || localInspectable === undefined)
      return;
    if (remoteInspectable !== localInspectable) refreshTokenDetails();
  }, [remoteInspectable, localInspectable, allTokenInspectable]);

  const hasInspectionRight = getHasInspectionRight({
    tokenDetails,
    thisDeviceRemoteToken,
    allTokenInspectable,
  });

  // After the loading timeout, or when forced from the debug screen. Like
  // getMobileTokenStatus, never fall back without the inspection right.
  const mobileTokenStatus =
    isTimeout && hasInspectionRight === false
      ? 'success-not-inspectable'
      : isTimeout || alwaysFallback
        ? enable_token_fallback_on_timeout
          ? getFallbackStatus(use_trygg_overgang_qr_code)
          : 'loading'
        : tokenStatus;

  const isInspectable = getIsInspectableFromStatus(mobileTokenStatus);

  /**
   * Remove the token from the account, log out of the SDK and reset the token
   * state. Used at logout and by the debug wipe.
   */
  const tearDownToken = useCallback(
    async (description: string) => {
      await removeTokenAndLogout({tokenId, description});
      // The SDK needs `login` after `logout`. After logging out there is a new
      // (anonymous) user, who logs in anyway. The debug wipe keeps the user,
      // so forget them to make the next run log in.
      await storage.remove('@ATB_last_mobile_token_user');
      // Forget the old token's data without fetching it again: after the
      // logout, a refetch of the token list would wait in the SDK until the
      // next `login`
      queryClient.removeQueries({queryKey: [MOBILE_TOKEN_QUERY_KEY]});
    },
    [queryClient, tokenId],
  );

  return (
    <MobileTokenContext.Provider
      value={{
        tokens: remoteTokens || [],
        mobileTokenStatus,
        isInspectable,
        retry: useCallback(() => {
          Bugsnag.leaveBreadcrumb('Retrying mobile token load');
          // A new retry count starts the SDK again. Only the token list is
          // reset: resetting the start query would also start the old run again.
          queryClient.resetQueries({
            queryKey: [MOBILE_TOKEN_QUERY_KEY, LIST_REMOTE_TOKENS_QUERY_KEY],
          });
          setRetryCount((count) => count + 1);
        }, [queryClient]),
        clearTokenAtLogout: useCallback(async () => {
          setIsLoggingOut(true);
          await tearDownToken('Error removing token at logout');
        }, [tearDownToken]),
        getTokenToggleDetails,
        refreshTokenDetails,
        tokenDetails,
        debug: {
          errorDetails,
          remoteTokensStatus,
          remoteTokenError,
          removeRemoteToken: async (tokenId) => {
            // token-service answers with an empty body, so `removed` is never
            // set. The call throws if the removal fails.
            try {
              await tokenService.removeToken(tokenId, uuid());
            } catch (err: any) {
              logToBugsnag('Error removing token from debug', {
                kind: err?.kind,
                message: err?.message,
              });
              return;
            }
            queryClient.invalidateQueries({
              queryKey: [MOBILE_TOKEN_QUERY_KEY, LIST_REMOTE_TOKENS_QUERY_KEY],
            });
          },
          createToken: async () => {
            try {
              await AbtMobileClient.login(CONTEXT_ID);
            } catch (err: any) {
              logToBugsnag(
                'Error creating token from debug',
                errorToMetadata(err),
              );
            }
          },
          wipeToken: async () => {
            await tearDownToken('Error removing token from debug');
            // Start again with a fresh token
            setRetryCount((count) => count + 1);
          },
          setAlwaysFallback,
          alwaysFallback,
          setAllTokenInspectable,
          allTokenInspectable,
        },
      }}
    >
      {children}
    </MobileTokenContext.Provider>
  );
};

export function useMobileTokenContext() {
  const context = useContext(MobileTokenContext);
  if (context === undefined) {
    throw new Error(
      'useMobileTokenContextState must be used within a MobileTokenContextProvider',
    );
  }
  return context;
}

function timeoutHandler<T>(fn: () => T, timeoutInSeconds: number): () => void {
  if (timeoutInSeconds <= 0) {
    // Do nothing, as timeout is deactivated
    return () => {};
  }

  const timeoutId = setTimeout(fn, timeoutInSeconds * 1000);

  return () => {
    clearTimeout(timeoutId);
  };
}

/**
 * Determines if a mobile token status is inspectable.
 *
 * Inspectable means that the token has the `TICKET_INSPECTION` right on the backoffice.
 *
 * @param mobileTokenStatus - The current status of the mobile token.
 *   - `'success-and-inspectable'`: The token is successfully generated and can be inspected.
 *   - `'fallback'`: The token is in a fallback state and can be inspected.
 *   - `'staticQr'`: The token is represented as a static QR and can be inspected.
 *   - `'error'`: The token generation failed and is not inspectable.
 *   - `'success-not-inspectable'`: The token is generated but cannot be inspected.
 *   - `'loading'`: The token is in the process of being generated and is not inspectable.
 * @returns `true` if the status is inspectable, otherwise `false`.
 */
export const getIsInspectableFromStatus = (
  mobileTokenStatus: MobileTokenStatus,
): boolean => {
  switch (mobileTokenStatus) {
    case 'success-and-inspectable':
    case 'fallback':
    case 'staticQr':
      return true;
    case 'error':
    case 'success-not-inspectable':
    case 'loading':
      return false;
  }
};

const getTokenToggleDetails = async () => {
  try {
    return await tokenService.getTokenToggleDetails();
  } catch {
    return undefined;
  }
};

const refreshTokenDetails = async () => {
  try {
    await AbtMobileClient.updateLocalTokenFromRemote(CONTEXT_ID);
  } catch (err: any) {
    // Only a breadcrumb: the SDK logger already sends the error to Bugsnag
    logToBugsnag('Error refreshing token details', errorToMetadata(err));
  }
};
