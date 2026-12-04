import {v4 as uuid} from 'uuid';
import {
  errorToMetadata,
  logToBugsnag,
  notifyBugsnag,
} from '@atb/utils/bugsnag-utils';
import {AbtMobileClient, CONTEXT_ID} from './mobileTokenClient';
import {tokenService} from './tokenService';
import {clearAttestationRequirement} from './attestation-requirement';

/**
 * Removes this device's token from the account and logs out of the SDK.
 */
export const removeTokenAndLogout = async ({
  tokenId,
  description,
}: {
  tokenId: string | undefined;
  /** Bugsnag description for a failed removal */
  description: string;
}) => {
  // Best effort: remove the token from the account, so it doesn't keep the
  // inspection right after logout
  if (tokenId) {
    try {
      await tokenService.removeToken(tokenId, uuid());
    } catch (err: any) {
      // The API client rejects with an error response, not an Error
      const error =
        err instanceof Error
          ? err
          : new Error(err?.message ?? 'Error removing token');
      notifyBugsnag(error, {
        errorGroupHash: 'token',
        metadata: {description, kind: err?.kind},
      });
    }
  }
  // Don't report the old token's reattestation requirement for the next user
  clearAttestationRequirement();
  try {
    await AbtMobileClient.logout(CONTEXT_ID);
  } catch (err: any) {
    // Only a breadcrumb: the SDK logger already sends the error to Bugsnag.
    // Go on, so the token state is still cleaned up.
    logToBugsnag('Error logging out of the mobile token', errorToMetadata(err));
  }
};
