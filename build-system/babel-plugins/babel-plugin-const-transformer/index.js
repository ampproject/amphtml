/**
 * @interface {import('@babel/core').PluginPass}
 * @param {import('@babel/core')} babel
 * @return {import('@babel/core').PluginObject}
 */
module.exports = function ({types: t}) {
  return {
    visitor: {
      VariableDeclaration(path) {
        if (path.node.kind !== 'const') {
          return;
        }

        path.replaceWith(t.variableDeclaration('let', path.node.declarations));
      },
    },
  };
};
