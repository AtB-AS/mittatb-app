module.exports = {
  preset: '@react-native/jest-preset',
  testEnvironment: 'node',
  testRegex: '\\.test\\.tsx?$',
  moduleNameMapper: {
    '^@atb/(.*)$': '<rootDir>/src/$1',
  },
  globalSetup: './__tests__/test-setup.js',
  coverageThreshold: {
    './src/modules/purchase-selection/': {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100,
    },
  },
  // Added polylabel, tinyqueue, @react-navigation & Entur's token errors to RN allowlist so Jest can transpile ESM packages.
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-native-community|@react-navigation|polylabel|tinyqueue|@entur-private/abt-token-server-javascript-interface)/)',
  ],
};
