jest.setTimeout(10000);

// Babel >=7.2x fixture runner defaults to externalHelpers: true, which needs
// @babel/plugin-external-helpers; restore the old default (off) for our fixtures.
jest.mock('@babel/helper-plugin-test-runner', () => {
  const path = require('path');
  const runner = jest.requireActual(
    '@babel/helper-transform-fixture-test-runner'
  ).default;
  return {
    default: (loc) =>
      runner(
        path.join(loc, 'fixtures'),
        path.basename(path.dirname(loc)),
        {},
        {},
        (_opts, task) => {
          task.externalHelpers = false;
        }
      ),
  };
});
