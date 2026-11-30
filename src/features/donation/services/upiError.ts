type PayUErrorLike = {
  errorCode?: unknown;
  errorMsg?: unknown;
  message?: unknown;
};

export const NO_UPI_APP_TITLE = 'No UPI app found';
export const NO_UPI_APP_MESSAGE =
  'Install a UPI app such as Google Pay, PhonePe, or Paytm to pay with UPI, or choose another payment method.';

function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function isNoUpiAppError(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const error = data as PayUErrorLike;
  const code = asText(error.errorCode).trim().toUpperCase();
  const message = `${asText(error.errorMsg)} ${asText(error.message)}`
    .trim()
    .toLowerCase();

  if (code === 'NO_UPI_APP' || code === 'NO_UPI_APP_AVAILABLE') return true;

  return (
    /no\s+upi\s+app/.test(message) ||
    /upi\s+app.{0,40}(not\s+installed|not\s+available|not\s+found)/.test(
      message,
    ) ||
    /no\s+(?:upi\s+)?app.{0,40}(?:found|available).{0,40}upi/.test(message) ||
    (/activitynotfound/.test(message) && /upi/.test(message))
  );
}
