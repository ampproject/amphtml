'use strict';

module.exports = {
  create(context) {
    return {
      Function(node) {
        if (!node.generator) {
          return;
        }
        context.report({
          node,
          message: 'Generator functions are foribdden.',
        });
      },
    };
  },
};
