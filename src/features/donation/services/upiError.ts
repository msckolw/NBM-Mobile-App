type PayUErrorLike = Record<string, unknown>;

export const NO_UPI_APP_TITLE = 'No UPI app found';
export const NO_UPI_APP_MESSAGE =
  'Install a UPI app to pay with UPI, or choose another payment method.';

// PayU's UPI SDK uses 1004 when the selected UPI app is not installed.
const NO_UPI_APP_CODES = new Set(['1004', 'NO_UPI_APP', 'NO_UPI_APP_AVAILABLE']);

function collectText(value: unknown, collected: string[] = [], depth = 0): string[] {
  if (depth > 6 || value === undefined || value === null) return collected;

  if (typeof value === 'string') {
    collected.push(value);

    const trimmed = value.trim();
    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']'))
    ) {
      try {
        collectText(JSON.parse(trimmed), collected, depth + 1);
      } catch {
        // Not JSON; the raw string is enough for text matching.
      }
    }
    return collected;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    collected.push(String(value));
    return collected;
  }

  if (Array.isArray(value)) {
    for (const item of value) collectText(item, collected, depth + 1);
    return collected;
  }

  if (typeof value === 'object') {
    for (const [key, item] of Object.entries(value as PayUErrorLike)) {
      const normalizedKey = key.toLowerCase();
      if (normalizedKey.includes('code')) collected.push(String(item));
      collectText(item, collected, depth + 1);
    }
  }

  return collected;
}

export function isNoUpiAppError(data: unknown): boolean {
  const texts = collectText(data);
  const codes = texts.map(text => text.trim().toUpperCase());

  if (codes.some(code => NO_UPI_APP_CODES.has(code))) return true;

  const message = texts
    .join(' ')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return (
    /invoking app not installed/.test(message) ||
    /no\s+upi\s+app/.test(message) ||
    /upi\s+app.{0,40}(?:not\s+installed|not\s+available|not\s+found)/.test(
      message,
    ) ||
    /no\s+(?:upi\s+)?app.{0,40}(?:found|available).{0,40}upi/.test(message) ||
    /app.{0,20}not.{0,20}installed.{0,40}upi/.test(message) ||
    (/activitynotfound/.test(message) && /upi/.test(message))
  );
}
