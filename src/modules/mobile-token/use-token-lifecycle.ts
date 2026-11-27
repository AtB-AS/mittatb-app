import {useQuery} from '@tanstack/react-query';
import {startToken} from './start-token';
import {MOBILE_TOKEN_QUERY_KEY} from './utils';

/**
 * Status of the SDK `start`/`login` call for the current user.
 */
export type LifecycleStatus = 'pending' | 'done';

type Args = {
  enabled: boolean;
  userId: string | undefined;
  /** A new value starts the SDK again */
  retryCount: number;
};

/**
 * Starts the SDK for the logged in user, once per user and retry. If the user
 * has changed since the last time, a fresh token is created with `login`.
 * Otherwise `start` loads the stored token, and renews or creates it if
 * needed. There is always a user: after logging out, an anonymous one.
 *
 * While disabled, for example while auth fetches a new id token, the result
 * for the current user is kept.
 */
export const useTokenLifecycle = ({enabled, userId, retryCount}: Args) => {
  const {data: ok, isSuccess} = useQuery({
    queryKey: [MOBILE_TOKEN_QUERY_KEY, 'start', userId, retryCount],
    queryFn: () => startToken(userId!),
    enabled: enabled && !!userId,
    staleTime: Infinity,
    retry: false,
  });

  const lifecycleStatus: LifecycleStatus = isSuccess ? 'done' : 'pending';

  /**
   * `start`/`login` failed. The SDK doesn't always report the error in
   * `errorDetails`, so don't wait for it.
   */
  const isStartFailed = isSuccess && !ok;

  return {lifecycleStatus, isStartFailed};
};
