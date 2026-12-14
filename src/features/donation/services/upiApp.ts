import {Linking, Platform} from 'react-native';
import {devLog} from '../../../utils/devLog';

// Android 11+ needs these schemes in <queries> for canOpenURL to see UPI apps.
const UPI_URLS = [
  'upi://pay?pa=test@upi&pn=NBM&am=1&cu=INR',
  'gpay://upi/pay?pa=test@upi&pn=NBM&am=1&cu=INR',
  'phonepe://pay?pa=test@upi&pn=NBM&am=1&cu=INR',
  'paytm://pay?pa=test@upi&pn=NBM&am=1&cu=INR',
  'bhim://pay?pa=test@upi&pn=NBM&am=1&cu=INR',
];

export async function hasUpiAppInstalled(): Promise<boolean> {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return false;

  const results = await Promise.all(
    UPI_URLS.map(url => Linking.canOpenURL(url).catch(() => false)),
  );
  const found = results.some(Boolean);

  devLog('UPI app availability', {found, availableChecks: results.filter(Boolean).length});
  return found;
}
