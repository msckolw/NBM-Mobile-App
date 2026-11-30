import {ENV} from '../../../config/env';

const DEFAULT_HASH_VAR = 'default';
const BIN_BASE_DETAILS = 'binBaseDetails';

const DEFAULT_VAR_HASH_NAMES = new Set([
  'get_sdk_configuration',
  'get_all_offer_details',
  'quickPayEvent',
]);

export type PayUHashEvent = {
  hashName?: string;
  hashString?: string;
  // CheckoutPro V2 sends the request JSON here, followed by '|date|'.
  signing_string?: string;
  binNumber?: string;
  cardNumber?: string;
  bin?: string;
  var1?: string;
};

const firstSixDigits = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null;
  }

  const digits = value.replace(/\D/g, '');
  return digits.length >= 6 ? digits.slice(0, 6) : null;
};

// PayU's V2 binBaseDetails event uses `signing_string`, e.g.
// `{"cardNumber":"4111111111111111","amount":"100",...}|Mon, 23 Nov 2026 ... GMT|`
const extractBinFromSigningString = (signingString: string): string | null => {
  try {
    const jsonPart = signingString.split('|')[0];
    const request = JSON.parse(jsonPart);

    return (
      firstSixDigits(request?.cardNumber) ??
      firstSixDigits(request?.bin) ??
      firstSixDigits(request?.binNumber)
    );
  } catch {
    return null;
  }
};

// var1 for binBaseDetails is the first six digits of the card (the BIN).
// SDK versions differ, so check the dedicated fields, the V2 signing string,
// and the classic pipe-separated hash string.
export const extractBinNumber = (data: PayUHashEvent): string | null => {
  const sdkFields = data.hashString?.split('|') ?? [];

  const candidates: Array<string | null> = [
    firstSixDigits(data.binNumber),
    firstSixDigits(data.cardNumber),
    firstSixDigits(data.bin),
    firstSixDigits(data.var1),
    data.signing_string ? extractBinFromSigningString(data.signing_string) : null,
    firstSixDigits(sdkFields.length >= 3 ? sdkFields[2] : data.hashString),
  ];

  return candidates.find(candidate => candidate !== null) ?? null;
};

/**
 * Builds the string the hash backend expects: `merchantKey|hashName|var1|`
 * (exactly four pipe-separated fields, with a trailing pipe).
 *
 * Returns null only when the command is unknown or PayU supplied no string at
 * all, so the caller can skip that request instead of sending garbage.
 */
export const buildPayUHashString = (data: PayUHashEvent): string | null => {
  const {hashName} = data;

  if (!hashName) {
    return null;
  }

  if (hashName === BIN_BASE_DETAILS) {
    const binNumber = extractBinNumber(data) ?? DEFAULT_HASH_VAR;

    return `${ENV.PAYU_MERCHANT_KEY}|${hashName}|${binNumber}|`;
  }

  if (DEFAULT_VAR_HASH_NAMES.has(hashName)) {
    return `${ENV.PAYU_MERCHANT_KEY}|${hashName}|${DEFAULT_HASH_VAR}|`;
  }

  // Payment hashes contain transaction-specific fields prepared by PayU.
  return data.hashString ?? null;
};
