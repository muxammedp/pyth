'use strict';

function methodNotAllowed(req, res, next) {
  const allowed = Object.keys(req.route.methods)
    .filter(method => method !== '_all')
    .map(method => method.toUpperCase());
  res.set('Allow', allowed.join(', '));
  const error = new Error('Use ' + allowed.join(' or ') + ' for this path.');
  error.status = 405;
  next(error);
}

module.exports = methodNotAllowed;
