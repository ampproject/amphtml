'use strict';

const path = require('path');
const {
  MessageChannel,
  Worker,
  receiveMessageOnPort,
} = require('worker_threads');

const WORKER_TIMEOUT_MS = 30000;

/** @typedef {{message: {result?: object, error?: *}}} */
let MessageDef;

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
    const currentWorker = new Worker(path.join(__dirname, 'init-sync.js'), {
      execArgv: [],
    });

    const resetWorker = () => {
      if (worker === currentWorker) {
        worker = null;
      }
    };

    currentWorker
      // Drop inactive worker so subsequent calls spawn a new one, and prevent
      // async worker errors (e.g. detached cache rejections) from crashing the
      // caller.
      .once('error', resetWorker)
      .once('exit', resetWorker)
      // Don't keep the event loop alive on process exit.
      .unref();

    worker = currentWorker;
  }

  const signal = new Int32Array(new SharedArrayBuffer(4));
  const {port1, port2} = new MessageChannel();
  worker.postMessage({signal, port: port1, cssStr, opt_filename}, [port1]);

  // Bound the wait so an unrecoverable worker crash before messaging can't hang
  // forever.
  if (Atomics.wait(signal, 0, 0, WORKER_TIMEOUT_MS) === 'timed-out') {
    port2.close();
    worker.terminate();
    worker = null;
    throw new Error(
      `Timed out after ${WORKER_TIMEOUT_MS}ms waiting for CSS transform worker`
    );
  }

  const {message} = /** @type {MessageDef} */ (receiveMessageOnPort(port2));
  port2.close();

  if (message.error) {
    throw message.error;
  }
  return /** @type {object} */ (message.result);
}

module.exports = {
  transformCssSync,
};
