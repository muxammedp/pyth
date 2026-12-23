'use strict';

const { STATUS_CODES } = require('node:http');
const { ValidationError, NotFound } = require('../lib/errors');

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.status || err.statusCode || 500;
  if (err instanceof NotFound) status = 404;
  if (err instanceof ValidationError) status = 400;
  let message = err.message;
  if (status >= 500) {
    console.error(err.stack);
    message = 'The server could not complete your request. Please try again.';
  }
  if (status === 413) message = 'Form submissions must be 10 KB or smaller.';
  if (err.type === 'entity.parse.failed') message = 'The request body is invalid.';

  res.status(status);
  const title = STATUS_CODES[status] || 'Error';
  const errors = err instanceof ValidationError ? err.details : {};
  if (res.locals.api || req.path.startsWith('/api/')) {
    if (err instanceof ValidationError) return res.json({ error: 'ValidationError', details: errors });
    return res.json({ error: title.replaceAll(' ', ''), message });
  }
  if (res.locals.form && err instanceof ValidationError) {
    const { view, ...fields } = res.locals.form;
    return res.render(view, { ...fields, errors });
  }
  res.render('error', { status, title, message, errors });
}

module.exports = errorHandler;
