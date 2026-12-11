'use strict';

const {parentPort} = require('worker_threads');
const {transformCssString} = require('./jsify-css');

if (parentPort) {
  parentPort.on('message', async ({cssStr, opt_filename, port, signal}) => {
    let response;
    try {
      response = {result: await transformCssString(cssStr, opt_filename)};
    } catch (error) {
      response = {error};
    }
    try {
      port./*OK*/ postMessage(response);
    } catch {
      port./*OK*/ postMessage({error: new Error(String(response.error))});
    } finally {
      port.close();
      Atomics.store(signal, 0, 1);
      Atomics.notify(signal, 0);
    }
  });
}
