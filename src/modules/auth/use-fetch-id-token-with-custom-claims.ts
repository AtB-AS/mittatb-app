import {Dispatch, useEffect} from 'react';
import {AuthReducerAction} from './types';
import {AuthReducerState} from './AuthContext';
import {useQuery} from '@tanstack/react-query';
import {
  errorToMetadata,
  logToBugsnag,
  notifyBugsnag,
} from '@atb/utils/bugsnag-utils';
import {IdTokenResult} from '@react-native-firebase/auth';

/**
 * Variable signalling whether the next fetch id token request should be force
 * refreshed or not. The first request should not be force refreshed, but
 * retries should.
 */
let shouldForceRefresh = false;

const FETCH_ID_TOKEN_RETRY_COUNT = 3;

/**
 * Fetch the id token for the user. The id token is only "accepted" if it
 * contains custom claims (checked by looking up the 'customer-number' claim).
 *
 * If the custom claim is not present on the id token, or fetching fails, it
 * will try to force refresh id token up to 3 times with a linear backoff
 * starting at 3 seconds.
 */
export const useFetchIdTokenWithCustomClaims = (
  state: AuthReducerState,
  dispatch: Dispatch<AuthReducerAction>,
) => {
  useEffect(() => {
    shouldForceRefresh = false;
  }, [state.user]);

  const query = useQuery({
    queryKey: ['FETCH_ID_TOKEN'],
    queryFn: async () => {
      logToBugsnag(
        `Fetching id token with force refresh ${
          shouldForceRefresh ? 'on' : 'off'
        }`,
      );

      let idToken: IdTokenResult;
      try {
        idToken = await state.user!.getIdTokenResult(shouldForceRefresh); // Force refresh from server if retry
      } catch (err) {
        logToBugsnag('Error when fetching id token', errorToMetadata(err));
        throw err;
      }
      const isMissingCustomClaims = !idToken?.claims['customer_number'];
      if (isMissingCustomClaims) {
        const errMsg = 'Fetched id token, but custom claims are missing';
        logToBugsnag(errMsg);
        shouldForceRefresh = true;
        throw new Error(errMsg);
      }
      return idToken;
    },
    enabled: !!state.user && state.authStatus === 'fetching-id-token',
    retry: FETCH_ID_TOKEN_RETRY_COUNT,
    retryDelay: (attempt) => (attempt + 1) * 2000,
  });

  // dataUpdatedAt is included so SET_ID_TOKEN is dispatched after every
  // successful fetch, also when the token is unchanged and structural sharing
  // keeps the same query.data reference.
  useEffect(() => {
    if (query.data) {
      dispatch({type: 'SET_ID_TOKEN', idTokenResult: query.data});
    }
  }, [dispatch, query.data, query.dataUpdatedAt]);

  useEffect(() => {
    if (query.error) {
      notifyBugsnag(
        `No id token with custom claims received after ${
          query.failureCount - 1
        } retries`,
        {
          errorGroupHash: 'AuthError',
          metadata: errorToMetadata(query.error),
        },
      );
      dispatch({type: 'SET_FETCH_ID_TOKEN_TIMEOUT'});
    }
  }, [dispatch, query.error, query.failureCount]);
};
