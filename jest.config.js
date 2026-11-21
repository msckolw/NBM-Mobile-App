module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: [
    '<rootDir>/node_modules/react-native-gesture-handler/jestSetup.js',
    '<rootDir>/jest.setup.js',
  ],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-gesture-handler|react-native-safe-area-context|react-native-screens|react-native-vector-icons|react-native-bootsplash|react-native-reanimated|react-native-worklets|react-redux|@reduxjs|redux|redux-persist|immer|reselect|redux-thunk|react-hook-form|@hookform|yup|zod|axios)/)',
  ],
};
