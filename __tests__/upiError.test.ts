import {isNoUpiAppError} from '../src/features/donation/services/upiError';

describe('isNoUpiAppError', () => {
  it('recognizes PayU no-UPI-app errors', () => {
    expect(isNoUpiAppError({errorCode: 'NO_UPI_APP'})).toBe(true);
    expect(
      isNoUpiAppError({errorMsg: 'No UPI app found on this device'}),
    ).toBe(true);
    expect(
      isNoUpiAppError({errorMsg: 'UPI app not installed'}),
    ).toBe(true);
    expect(
      isNoUpiAppError({
        errorMsg: 'ActivityNotFoundException: No app found to handle upi://pay',
      }),
    ).toBe(true);
  });

  it('does not treat unrelated PayU failures as no-UPI-app errors', () => {
    expect(isNoUpiAppError({errorCode: '5019', errorMsg: 'Invalid Hash.'})).toBe(
      false,
    );
    expect(isNoUpiAppError(undefined)).toBe(false);
    expect(isNoUpiAppError({errorMsg: 'Payment failed'})).toBe(false);
  });
});
