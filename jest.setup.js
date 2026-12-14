const mockReact = require('react');

globalThis.__APP_START_TIME__ = Date.now();

jest.mock('./src/utils/devLog', () => ({
  devLog: jest.fn(),
  redactSensitive: value => value,
}));

jest.mock('redux-persist', () => {
  const actual = jest.requireActual('redux-persist');
  return {
    ...actual,
    persistStore: jest.fn(() => ({
      pause: jest.fn(),
      purge: jest.fn(),
      flush: jest.fn(() => Promise.resolve()),
      subscribe: jest.fn(() => jest.fn()),
      getState: jest.fn(() => ({})),
    })),
  };
});

jest.mock('redux-persist/integration/react', () => ({
  PersistGate: ({children}) => children,
}));

jest.mock('react-native-bootsplash', () => ({
  __esModule: true,
  default: {
    hide: jest.fn(() => Promise.resolve()),
    show: jest.fn(() => Promise.resolve()),
    isVisible: jest.fn(() => Promise.resolve(false)),
    getVisibilityStatus: jest.fn(() => Promise.resolve('hidden')),
  },
}));

jest.mock('react-native-config', () => ({
  __esModule: true,
  default: {
    APP_ENV: 'test',
    GOOGLE_WEB_CLIENT_ID: 'test-client-id',
    API_BASE_URL: 'https://example.test/api',
    PAYU_ENVIRONMENT: '1',
    PAYU_MERCHANT_KEY: 'test-key',
  },
}));

jest.mock('@react-native-firebase/app', () => ({
  __esModule: true,
  default: {},
  firebase: {
    apps: [],
    initializeApp: jest.fn(),
  },
}));

jest.mock('@react-native-firebase/analytics', () => ({
  getAnalytics: jest.fn(() => ({})),
  logEvent: jest.fn(() => Promise.resolve()),
  setUserId: jest.fn(() => Promise.resolve()),
  setUserProperty: jest.fn(() => Promise.resolve()),
}));

jest.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: jest.fn(() => ({})),
  log: jest.fn(),
  recordError: jest.fn(),
  setAttribute: jest.fn(),
  setUserId: jest.fn(),
}));

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    fetch: jest.fn(() =>
      Promise.resolve({
        isConnected: true,
        isInternetReachable: true,
        type: 'wifi',
      }),
    ),
    addEventListener: jest.fn(() => jest.fn()),
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('react-native-keychain', () => ({
  setGenericPassword: jest.fn(() => Promise.resolve()),
  getGenericPassword: jest.fn(() => Promise.resolve(false)),
  resetGenericPassword: jest.fn(() => Promise.resolve()),
}));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(() => Promise.resolve(true)),
    signIn: jest.fn(() => Promise.resolve({})),
    signOut: jest.fn(() => Promise.resolve()),
    revokeAccess: jest.fn(() => Promise.resolve()),
    isSignedIn: jest.fn(() => Promise.resolve(false)),
    getCurrentUser: jest.fn(() => Promise.resolve(null)),
  },
  GoogleSigninButton: {
    Size: {Small: 1, Medium: 2, Large: 3},
    Style: {Dark: 1, Light: 2},
  },
}));

jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {
    getUniqueId: jest.fn(() => 'test-device-id'),
    getVersion: jest.fn(() => '0.0.1'),
    getBuildNumber: jest.fn(() => '1'),
    getModel: jest.fn(() => 'test-model'),
    getSystemName: jest.fn(() => 'test-os'),
    getSystemVersion: jest.fn(() => '1'),
    getManufacturer: jest.fn(() => 'test-manufacturer'),
    getManufacturerSync: jest.fn(() => 'test-manufacturer'),
    isEmulator: jest.fn(() => Promise.resolve(true)),
    isEmulatorSync: jest.fn(() => true),
  },
}));

jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {
    show: jest.fn(),
    hide: jest.fn(),
  },
}));

jest.mock('react-native-webview', () => ({
  WebView: props => mockReact.createElement('WebView', props),
}));

jest.mock('@d11/react-native-fast-image', () => {
  const FastImage = props => mockReact.createElement('FastImage', props);
  FastImage.priority = {low: 0, normal: 1, high: 2};
  FastImage.cacheControl = {immutable: 0, web: 1, cacheOnly: 2};
  FastImage.resizeMode = {
    contain: 0,
    cover: 1,
    stretch: 2,
    center: 3,
  };
  FastImage.preload = jest.fn();
  return {__esModule: true, default: FastImage};
});

jest.mock('react-native-haptic-feedback', () => ({
  __esModule: true,
  default: {trigger: jest.fn()},
}));

jest.mock('payu-non-seam-less-react', () => ({
  __esModule: true,
  default: {
    openCheckoutScreen: jest.fn(),
    makeHttpRequest: jest.fn(() => Promise.resolve('{}')),
    hashGenerated: jest.fn(),
  },
}));

jest.mock('react-native-uuid', () => ({
  __esModule: true,
  default: {v4: jest.fn(() => 'test-idempotency-key')},
}));
