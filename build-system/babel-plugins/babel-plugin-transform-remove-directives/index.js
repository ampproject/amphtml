/**
 * @interface {import('@babel/core').PluginPass}
 * @return {import('@babel/core').PluginObject}
 */
module.exports = function () {
  return {
    name: 'remove-strict-directives',
    visitor: {
      Directive(path) {
        const {node} = path;
        if (node.value.value === 'use strict') {
          path.remove();
        }
      },
    },
  };
};
