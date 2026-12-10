'use strict';

module.exports = {
  create(context) {
    return {
      BigIntLiteral(node) {
        context.report({
          node,
          message: 'BigInts are forbidden.',
        });
      },
    };
  },
};
