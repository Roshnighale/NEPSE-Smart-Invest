/*
 * Central error handling. Every error ends up here and is returned as:
 *   { success: false, message: "...", errors?: [...] }
 * Internal details (stack traces) are never sent to the browser in production.
 */
const ApiError = require('../utils/ApiError');
const { env } = require('../config/env');

function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let errors = err.details;

  // Mongoose validation error -> 400 with field messages
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  // Invalid MongoDB id, e.g. /users/abc
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  }

  // Duplicate unique field, e.g. email already registered
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = field === 'email' ? 'An account with this email already exists' : `Duplicate value for ${field}`;
  }

  // Body bigger than the allowed size
  if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'The data sent is too large';
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON';
  }

  if (statusCode >= 500) {
    console.error('[error]', err);
    if (env.isProduction) message = 'Internal server error';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    ...(!env.isProduction && statusCode >= 500 && { stack: err.stack }),
  });
}

module.exports = { notFound, errorHandler };
