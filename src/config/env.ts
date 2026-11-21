import Config from 'react-native-config';

const DEFAULT_API_BASE_URL =
  'https://thenbm-329287861933.asia-south1.run.app/api';

const DEFAULT_PAYU_MERCHANT_KEY = '0BPUp0';

export const ENV = {
  GOOGLE_WEB_CLIENT_ID: Config.GOOGLE_WEB_CLIENT_ID ?? '',
  API_BASE_URL: Config.API_BASE_URL || DEFAULT_API_BASE_URL,
  PAYU_MERCHANT_KEY: Config.PAYU_MERCHANT_KEY || DEFAULT_PAYU_MERCHANT_KEY,
};
