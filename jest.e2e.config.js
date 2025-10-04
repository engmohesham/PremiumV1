module.exports = {
  preset: 'jest-puppeteer',
  testMatch: ['**/__tests__/e2e/**/*.test.js'],
  setupFilesAfterEnv: ['<rootDir>/test/jest.e2e.setup.js'],
  testTimeout: 30000,
  collectCoverage: false,
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/frontend/$1',
  },
};

// This configuration sets up Jest with Puppeteer for end-to-end testing,
// maps module paths for the frontend, and configures test timeouts and setup files.
