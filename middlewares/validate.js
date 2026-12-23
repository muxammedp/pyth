'use strict';

const { validateInput } = require('../lib/validate');
const { ValidationError } = require('../lib/errors');

function validate(schema, source = 'body') {
  return function validateFields(req, res, next) {
    const { ok, values, errors } = validateInput(req[source] || {}, schema);
    if (!ok) {
      const error = new ValidationError(errors);
      error.status = 400;
      return next(error);
    }
    req.validated = values;
    next();
  };
}

module.exports = validate;
