'use strict';

const path = require('path');
const {
  MessageChannel,
  Worker,
  receiveMessageOnPort,
} = require('worker_threads');

/** @type {?Worker} */
let worker = null;

/**
 * Synchronously transforms a css string using postcss.
 *
 * Runs PostCSS in an in-process worker thread rather than a child process so
 * it terminates with the process and cannot leak an orphan holding stdio pipes
 * open when invoked from a worker thread (such as `@babel/register` v8).
 *
 * @param {string} cssStr the css text to transform
 * @param {!Object=} _opt_cssnano unused; retained for signature compatibility
 * @param {string=} opt_filename the filename of the file being transformed. Used for sourcemaps generation.
 * @return {object} The transformation result
 */
function transformCssSync(cssStr, _opt_cssnano, opt_filename) {
  if (!worker) {
    worker = new Worker(path.join(__dirname, 'init-sync.js'), {execArgv: []});
    worker.unref();
  }
  const signal = new Int32Array(new SharedArrayBuffer(4));
  const {port1, port2} = new MessageChannel();
  worker./*OK*/ postMessage({signal, port: port1, cssStr, opt_filename}, [
    port1,
  ]);
  Atomics.wait(signal, 0, 0);
  const {message} = /** @type {{message: {result?: object, error?: *}}} */ (
    receiveMessageOnPort(port2)
  );
  port2.close();
  if (message.error) {
    throw message.error;
  }
  return /** @type {object} */ (message.result);
}

module.exports = {
  transformCssSync,
};
