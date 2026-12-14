import {ENV} from '../src/config/env';
import {buildPayUHashString} from '../src/features/donation/services/payuHash';

const key = ENV.PAYU_MERCHANT_KEY;

describe('buildPayUHashString', () => {
  it('builds binBaseDetails with the BIN from the SDK hash string', () => {
    expect(
      buildPayUHashString({
        hashName: 'binBaseDetails',
        hashString: '123456',
      }),
    ).toBe(`${key}|binBaseDetails|123456|`);
  });

  it('trims binBaseDetails down to the first six card digits', () => {
    expect(
      buildPayUHashString({
        hashName: 'binBaseDetails',
        hashString: `${key}|binBaseDetails|4111-1111 1111-1111|`,
      }),
    ).toBe(`${key}|binBaseDetails|411111|`);
  });

  it('reads the BIN from the V2 signing_string', () => {
    expect(
      buildPayUHashString({
        hashName: 'binBaseDetails',
        signing_string:
          '{"cardNumber":"4111 1111 1111 1111","amount":"100"}|Mon, 23 Nov 2026 12:00:00 GMT|',
      }),
    ).toBe(`${key}|binBaseDetails|411111|`);
  });

  it('accepts a dedicated BIN field from the SDK event', () => {
    expect(
      buildPayUHashString({
        hashName: 'binBaseDetails',
        binNumber: '512345',
        hashString: `${key}|binBaseDetails|512345`,
      }),
    ).toBe(`${key}|binBaseDetails|512345|`);
  });

  it('uses default for the other auxiliary commands', () => {
    expect(
      buildPayUHashString({hashName: 'get_sdk_configuration'}),
    ).toBe(`${key}|get_sdk_configuration|default|`);
    expect(
      buildPayUHashString({hashName: 'get_all_offer_details'}),
    ).toBe(`${key}|get_all_offer_details|default|`);
    expect(buildPayUHashString({hashName: 'quickPayEvent'})).toBe(
      `${key}|quickPayEvent|default|`,
    );
  });

  it('passes PayU transaction hash strings through unchanged', () => {
    const paymentHashString = `${key}|txn-1|100|Product|First|email|||||||||||`;

    expect(
      buildPayUHashString({
        hashName: 'payment_hash',
        hashString: paymentHashString,
      }),
    ).toBe(paymentHashString);
  });

  it('falls back to default when no BIN is available', () => {
    expect(buildPayUHashString({hashName: 'binBaseDetails'})).toBe(
      `${key}|binBaseDetails|default|`,
    );
    expect(
      buildPayUHashString({
        hashName: 'binBaseDetails',
        signing_string: 'not json|Mon, 23 Nov 2026 12:00:00 GMT|',
      }),
    ).toBe(`${key}|binBaseDetails|default|`);
  });

  it('skips requests it cannot build safely', () => {
    expect(buildPayUHashString({})).toBeNull();
    expect(buildPayUHashString({hashName: 'unknown_command'})).toBeNull();
  });
});
