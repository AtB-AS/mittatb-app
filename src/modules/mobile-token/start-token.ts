import Bugsnag from '@bugsnag/react-native';
import {storage} from '@atb/modules/storage';
import {errorToMetadata, logToBugsnag} from '@atb/utils/bugsnag-utils';
import {AbtMobileClient, CONTEXT_ID} from './mobileTokenClient';

/**
 * `start` loads the stored token (and renews or creates it if needed) when it
 * belongs to this user, otherwise `login` creates a fresh token.
 *
 * @returns `false` if it failed
 */
export const startToken = async (userId: string): Promise<boolean> => {
  try {
    const lastUserId = await storage.get('@ATB_last_mobile_token_user');
    if (lastUserId === userId) {
      Bugsnag.leaveBreadcrumb(`Starting mobile token for user ${userId}`);
      await AbtMobileClient.start(CONTEXT_ID);
    } else {
      Bugsnag.leaveBreadcrumb(`Logging in mobile token for user ${userId}`);
      // A failed `login` keeps the current token, so clear the previous user's
      // token first. The new user then gets no token rather than someone
      // else's.
      await AbtMobileClient.logout(CONTEXT_ID);
      await AbtMobileClient.login(CONTEXT_ID);
      await storage.set('@ATB_last_mobile_token_user', userId);
    }
    return true;
  } catch (err: any) {
    // Only a breadcrumb: the SDK logger and the storage module already send
    // the error to Bugsnag
    logToBugsnag('Error starting mobile token', errorToMetadata(err));
    return false;
  }
};
