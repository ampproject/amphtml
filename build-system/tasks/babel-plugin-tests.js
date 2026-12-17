'use strict';

const {spawnSync} = require('child_process');
const jest = require('@jest/core');
const {isCiBuild} = require('../common/ci');

/**
 * Runs the jest-based tests for AMP's custom babel plugins in the current process.
 * @return {Promise<void>}
 */
async function runJest() {
  const projects = ['./build-system/babel-plugins'];
  const options = {
    automock: false,
    coveragePathIgnorePatterns: ['/node_modules/'],
    detectOpenHandles: true,
    modulePathIgnorePatterns: ['/test/fixtures/', '<rootDir>/build/'],
    reporters: [
      isCiBuild() ? 'jest-silent-reporter' : 'jest-progress-bar-reporter',
    ],
    setupFiles: ['./build-system/babel-plugins/testSetupFile.js'],
    testEnvironment: 'node',
    testPathIgnorePatterns: ['/node_modules/'],
    testRegex: '/babel-plugins/[^/]+/test/.+\\.m?js$',
    transformIgnorePatterns: ['/node_modules/'],
  };

  // The `jest.runCLI` command is undocumented. See the types file for object shape:
  // https://github.com/facebook/jest/blob/bd76829f66c5c0f3c6907b80010f19893cb0fc8c/packages/jest-test-result/src/types.ts#L74-L91.
  const aggregatedResults = await jest.runCLI(
    // TODO(#23582) the typing for jest.Config.Argv seems to be a little off.
    /** @type {*} */ (options),
    projects
  );
  if (!aggregatedResults.results.success) {
    throw new Error('See the logs above for details.');
  }
}

/**
 * Entry point for `amp babel-plugin-tests`. Spawns Node with
 * `--experimental-vm-modules` so Jest can load Babel 8's ESM packages via
 * `require(esm)`.
 * @return {Promise<void>}
 */
async function babelPluginTests() {
  if (!process.execArgv.includes('--experimental-vm-modules')) {
    const {status} = spawnSync(
      process.execPath,
      ['--experimental-vm-modules', __filename],
      {stdio: 'inherit'}
    );
    if (status !== 0) {
      throw new Error('See the logs above for details.');
    }
    return;
  }
  await runJest();
}

if (require.main === module) {
  runJest().catch(() => {
    process.exitCode = 1;
  });
}

module.exports = {
  babelPluginTests,
};

babelPluginTests.description =
  "Run the Jest based tests for AMP's custom babel plugins";
