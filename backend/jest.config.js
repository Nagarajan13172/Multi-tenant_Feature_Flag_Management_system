module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testTimeout: 20000,
  // Tests share a single Postgres instance and mutate/truncate tables, so they
  // must not run in parallel. `npm test` already passes --runInBand; this is a
  // belt-and-suspenders guard.
  maxWorkers: 1,
};
