import {useEffect, useRef} from 'react';
import {errorToMetadata, logToBugsnag} from '@atb/utils/bugsnag-utils';
import {AbtMobileClient, CONTEXT_ID} from './mobileTokenClient';

/**
 * Most times per session the app resets the token by itself, so automatic
 * resets can't loop. For example if the token list keeps leaving out the new
 * token. After that the status falls back.
 */
const MAX_AUTOMATIC_RESETS = 3;

type Args = {
  enabled: boolean;
  isMissingFromTokenList: boolean;
  tokenId: string | undefined;
};

/**
 * Replace the token when it is missing from the list, like the v3 app's
 * reset: `login` creates a fresh token. Once per token id, as a failed login
 * leaves the token as it was. Not while logging out: the removed token would
 * look missing, and `login` would create a new token for the old user.
 */
export const useAutomaticTokenReset = ({
  enabled,
  isMissingFromTokenList,
  tokenId,
}: Args) => {
  const automaticResetCount = useRef(0);

  useEffect(() => {
    if (!enabled || !isMissingFromTokenList) return;
    if (automaticResetCount.current >= MAX_AUTOMATIC_RESETS) return;
    automaticResetCount.current += 1;
    AbtMobileClient.login(CONTEXT_ID).catch((err) =>
      logToBugsnag('Error replacing missing token', errorToMetadata(err)),
    );
  }, [enabled, isMissingFromTokenList, tokenId]);
};
