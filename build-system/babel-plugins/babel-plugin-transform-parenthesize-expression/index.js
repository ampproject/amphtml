/**
 * @interface {import('@babel/core').PluginPass}
 * @param {import('@babel/core')} babel
 * @return {import('@babel/core').PluginObject}
 */
module.exports = function (babel) {
  const {types: t} = babel;
  return {
    visitor: {
      Expression: {
        exit(path) {
          const {node} = path;
          const {parenthesized} = node.extra || {};
          if (!parenthesized) {
            return;
          }

          path.replaceWith(t.parenthesizedExpression(node));
          path.skip();
        },
      },
    },
  };
};
