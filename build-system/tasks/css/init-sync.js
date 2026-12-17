'use strict';

/**
 * @fileoverview Worker-thread entry point for `jsify-css-sync.js`. Runs the
 * async PostCSS pipeline on behalf of synchronous callers (e.g.
 * `babel-plugin-transform-jss`) and signals completion via `Atomics.notify`.
 */

const {parentPort} = require('worker_threads');

if (!parentPort) {
  throw new Error('init-sync.js must be run in a worker thread');
}

parentPort.on('message', async ({cssStr, opt_filename, port, signal}) => {
  let response;
  try {
    // Lazy-require inside try so load failures in jsify-css/PostCSS wake
    // Atomics.wait immediately with the real error instead of timing out.
    const {transformCssString} = require('./jsify-css');
    response = {result: await transformCssString(cssStr, opt_filename)};
  } catch (error) {
    response = {error};
  }
  try {
    port.postMessage(response);
  } catch {
    // Fall back to a plain Error if the thrown value isn't structured-cloneable.
    port.postMessage({error: new Error(String(response.error))});
  } finally {
    // Always unblock the caller's Atomics.wait, even on error.
    port.close();
    Atomics.store(signal, 0, 1);
    Atomics.notify(signal, 0);
  }
});
