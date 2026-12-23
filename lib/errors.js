'use strict';

class ValidationError extends Error {
  constructor(details) {
    super('Check the highlighted fields.');
    this.name = 'ValidationError';
    this.details = details;
  }
}

class NotFound extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFound';
  }
}

module.exports = { ValidationError, NotFound };
