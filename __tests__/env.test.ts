import {ENV, resolveAppEnvironment, resolvePayUMode} from '../src/config/env';

describe('environment resolution', () => {
  it('maps app environment aliases', () => {
    expect(resolveAppEnvironment('dev')).toBe('development');
    expect(resolveAppEnvironment('qa')).toBe('test');
    expect(resolveAppEnvironment('prod')).toBe('production');
    expect(resolveAppEnvironment('live')).toBe('live');
  });

  it('maps PayU environment values used by the SDK', () => {
    expect(resolvePayUMode('1')).toBe('test');
    expect(resolvePayUMode('sandbox')).toBe('test');
    expect(resolvePayUMode('0')).toBe('live');
    expect(resolvePayUMode(undefined, 'live')).toBe('live');
  });

  it('rejects unknown environment values', () => {
    expect(() => resolveAppEnvironment('chaos')).toThrow(/APP_ENV/);
    expect(() => resolvePayUMode('2')).toThrow(/PAYU_ENVIRONMENT/);
  });

  it('exposes the SDK flag for the mocked test config', () => {
    expect(ENV.APP_ENV).toBe('test');
    expect(ENV.PAYU_MODE).toBe('test');
    expect(ENV.PAYU_ENVIRONMENT).toBe('1');
  });
});
