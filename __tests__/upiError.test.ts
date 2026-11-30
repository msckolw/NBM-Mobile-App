import {isNoUpiAppError} from '../src/features/donation/services/upiError';

describe('isNoUpiAppError', () => {
  it('recognizes PayU no-UPI-app errors', () => {
    expect(isNoUpiAppError({errorCode: 'NO_UPI_APP'})).toBe(true);
    expect(isNoUpiAppError({errorCode: 1004})).toBe(true);
    expect(
      isNoUpiAppError({
        errorCode: '1004',
        errorMsg: 'Invoking App not Installed: com.google.android.apps.nbu.paisa.user',
      }),
    ).toBe(true);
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

  it('recognizes no-UPI-app errors nested in PayU responses', () => {
    expect(
      isNoUpiAppError({
        merchantResponse: '{}',
        payuResponse: JSON.stringify({
          errorCode: '1004',
          error_Message: 'Invoking App not Installed: phonepe',
        }),
      }),
    ).toBe(true);
    expect(
      isNoUpiAppError({
        payuResponse: JSON.stringify({error: 'invoking_app_not_installed'}),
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
