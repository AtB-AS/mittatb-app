import {
  createGooglePayPaymentRequest,
  isGooglePayConfigured,
} from '@atb/modules/payment';
import {notifyBugsnag} from '@atb/utils/bugsnag-utils';
import {Buffer} from 'buffer';
import {Platform} from 'react-native';

export async function startGooglePayPayment({
  totalPrice,
  setPaymentData,
  onError,
}: {
  totalPrice: number;
  setPaymentData: (data: string) => void;
  onError: () => void;
}) {
  if (Platform.OS !== 'android') {
    notifyBugsnag(`Attempted to start Google Pay on ${Platform.OS}`);
    return;
  }
  if (!isGooglePayConfigured()) {
    notifyBugsnag('Google Pay was selected, but not configured');
    onError();
    return;
  }

  try {
    const paymentData = await createGooglePayPaymentRequest(totalPrice).show();

    if (!paymentData) return;

    setPaymentData(Buffer.from(JSON.stringify(paymentData)).toString('base64'));
  } catch (error: any) {
    if (error?.code === 'E_ALREADY_IN_PROGRESS') return;
    notifyBugsnag(error);
    onError();
  }
}
