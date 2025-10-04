module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/unit/**/*.test.js'],
  collectCoverageFrom: [
    'backend/controllers/**/*.js',
    'backend/models/**/*.js',
    '!**/node_modules/**',
  ],
  coverageDirectory: 'coverage/unit',
  coverageReporters: ['text', 'lcov'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/backend/$1',
  },
};
