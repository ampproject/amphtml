'use strict';

module.exports = {
  create(context) {
    return {
      ImportExpression(node) {
        context.report({
          node,
          message: 'Dynamic import is forbidden.',
        });
      },
    };
  },
};
