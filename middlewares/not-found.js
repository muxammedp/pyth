'use strict';

const { NotFound } = require('../lib/errors');

function notFound(req, res, next) {
  next(new NotFound('The requested page does not exist.'));
}

module.exports = notFound;
