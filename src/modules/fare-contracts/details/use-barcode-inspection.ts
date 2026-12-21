import {useEffect, useState} from 'react';
import {AbtMobileClient, CONTEXT_ID} from '@atb/modules/mobile-token';
import {errorToMetadata, logToBugsnag} from '@atb/utils/bugsnag-utils';

/**
 * Runs the SDK's barcode inspection for `AbtBarcodeInspectionView` while
 * `isActive` is true.
 *
 * @returns `true` if the inspection could not begin, so no barcode is shown
 */
export const useBarcodeInspection = (
  isActive: boolean,
  base64EncodedBarcode: boolean,
): boolean => {
  const [hasInspectionError, setHasInspectionError] = useState(false);

  useEffect(() => {
    // Only run inspection while the screen is focused and the app is in the
    // foreground. Re-running when the app becomes active again (e.g. after the
    // phone is unlocked) forces an immediate barcode refresh: the native ~30s
    // update timer is suspended while backgrounded, so the displayed barcode
    // would otherwise stay frozen and expire until the next tick fires.
    if (!isActive) return;

    // An earlier inspection can settle after a newer one has begun
    let isCurrent = true;

    // Prepare data for AbtBarcodeInspectionView
    AbtMobileClient.beginInspection(CONTEXT_ID, {
      visualInspection: {enabled: false},
      barcodeInspection: {
        base64EncodedBarcode,

        // Exclude some data to make the barcode more readable for scanners.
        // This is the same configuration as in the Entur app as of October
        // 2025.
        includedDeviceDetails: {
          application: false,
          os: false,
          network: false,
          nfc: false,
          bluetooth: false,
          attestation: false,
        },
      },
    })
      .then(() => isCurrent && setHasInspectionError(false))
      .catch((error) => {
        // Only a breadcrumb: the SDK logger already sends SDK errors to
        // Bugsnag
        logToBugsnag('Error beginning inspection', errorToMetadata(error));
        if (isCurrent) setHasInspectionError(true);
      });
    return () => {
      isCurrent = false;
      // Stop updating data for AbtBarcodeInspectionView when backgrounded,
      // navigated away, or unmounted.
      AbtMobileClient.endInspection(CONTEXT_ID).catch((error) =>
        logToBugsnag('Error ending inspection', errorToMetadata(error)),
      );
    };
  }, [base64EncodedBarcode, isActive]);

  return hasInspectionError;
};
