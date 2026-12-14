import Config from 'react-native-config';

export type AppEnvironment =
  | 'development'
  | 'test'
  | 'staging'
  | 'production'
  | 'live';

export type PayUMode = 'test' | 'live';

const APP_ENV_ALIASES: Record<string, AppEnvironment> = {
  dev: 'development',
  development: 'development',
  test: 'test',
  qa: 'test',
  staging: 'staging',
  stage: 'staging',
  production: 'production',
  prod: 'production',
  live: 'live',
};

const PAYU_MODE_ALIASES: Record<string, PayUMode> = {
  '0': 'live',
  live: 'live',
  production: 'live',
  prod: 'live',
  '1': 'test',
  test: 'test',
  sandbox: 'test',
};

const DEFAULT_API_BASE_URL =
  'https://thenbm-329287861933.asia-south1.run.app/api';

export function resolveAppEnvironment(value?: string | null): AppEnvironment {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase();
  if (!normalized) return 'development';
  const resolved = APP_ENV_ALIASES[normalized];
  if (!resolved) {
    throw new Error(`Unsupported APP_ENV "${value}". Use development, test, staging, production, or live.`);
  }
  return resolved;
}

export function resolvePayUMode(
  value?: string | null,
  fallback: PayUMode = 'test',
): PayUMode {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase();
  if (!normalized) return fallback;
  const resolved = PAYU_MODE_ALIASES[normalized];
  if (!resolved) {
    throw new Error(`Unsupported PAYU_ENVIRONMENT "${value}". Use 1/test or 0/live.`);
  }
  return resolved;
}

function isPlaceholder(value: string): boolean {
  return /^<[^>]+>$/.test(value.trim());
}

const APP_ENV = resolveAppEnvironment(Config.APP_ENV);
const IS_RELEASE_ENV = APP_ENV === 'production' || APP_ENV === 'live';
const PAYU_MODE = resolvePayUMode(
  Config.PAYU_ENVIRONMENT,
  IS_RELEASE_ENV ? 'live' : 'test',
);

const API_BASE_URL = String(Config.API_BASE_URL || DEFAULT_API_BASE_URL).replace(
  /\/+$/,
  '',
);
const PAYU_MERCHANT_KEY = String(
  Config.PAYU_MERCHANT_KEY ||
    (PAYU_MODE === 'live' ? '<LIVE_PAYU_KEY>' : '<TEST_PAYU_KEY>'),
);

if (isPlaceholder(PAYU_MERCHANT_KEY) && IS_RELEASE_ENV) {
  throw new Error(
    'Set PAYU_MERCHANT_KEY to the live PayU key before building a production/live app.',
  );
}
if (IS_RELEASE_ENV && !/^https:\/\//i.test(API_BASE_URL)) {
  throw new Error('Production/live builds require an HTTPS API_BASE_URL.');
}

export const ENV = {
  APP_ENV,
  GOOGLE_WEB_CLIENT_ID: Config.GOOGLE_WEB_CLIENT_ID ?? '',
  API_BASE_URL,
  PAYU_MERCHANT_KEY,
  // PayU's Android/iOS SDK expects '1' for test and '0' for production.
  PAYU_ENVIRONMENT: PAYU_MODE === 'live' ? '0' : '1',
  PAYU_MODE,
  isProduction: IS_RELEASE_ENV,
  isPayuLive: PAYU_MODE === 'live',
} as const;
