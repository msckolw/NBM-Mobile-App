const SENSITIVE_KEY =
  /^(authorization|access_?token|refresh_?token|id_?token|token|password|card_?number|cvv|pan|hash|hash_?string|email|phone|first_?name|last_?name)$/i;

const REDACTED = '[REDACTED]';

export const redactSensitive = <T>(value: T): T => {
  if (value instanceof Error || value instanceof Date) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(item => redactSensitive(item)) as T;
  }

  if (value && typeof value === 'object') {
    return Object.entries(value).reduce((result, [key, item]) => {
      result[key] = SENSITIVE_KEY.test(key)
        ? REDACTED
        : redactSensitive(item);
      return result;
    }, {} as Record<string, unknown>) as T;
  }

  return value;
};

export const devLog = (...args: unknown[]) => {
  if (__DEV__) {
    console.log(...args.map(arg => redactSensitive(arg)));
  }
};