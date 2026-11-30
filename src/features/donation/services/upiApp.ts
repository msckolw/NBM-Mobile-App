import {Linking, Platform} from 'react-native';

const UPI_PAY_URI = 'upi://pay';

// Android 11+ needs the `upi` scheme in <queries> for canOpenURL to see UPI apps.
export async function hasUpiAppInstalled(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;

  try {
    return await Linking.canOpenURL(UPI_PAY_URI);
  } catch {
    return false;
  }
}
