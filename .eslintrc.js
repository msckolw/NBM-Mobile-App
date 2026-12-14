module.exports = {
  root: true,
  extends: '@react-native',
  overrides: [
    {
      files: ['jest.config.js', 'jest.setup.js', '__tests__/**/*.{js,ts,tsx}'],
      env: {
        es2022: true,
        jest: true,
        node: true,
      },
    },
  ],
};
