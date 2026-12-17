/**
 * Ensure comments in minified build output is minimal.
 *
 * @interface {import('@babel/core').PluginPass}
 * @return {import('@babel/core').PluginObject}
 */
module.exports = function () {
  return {
    visitor: {
      Statement(path) {
        const {node} = path;
        const {trailingComments} = node;
        if (trailingComments?.length) {
          node.trailingComments = trailingComments.map((comment) => ({
            ...comment,
            value: comment.value.replace(/\s+/g, ' '),
          }));

          const next = /** @type {*} */ (path).getNextSibling();
          if (next?.node) {
            next.node.leadingComments = null;
          }
        }
      },
    },
  };
};
