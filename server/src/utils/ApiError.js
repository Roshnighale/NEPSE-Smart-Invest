/*
 * An error with an HTTP status code.
 * Throw it from any controller: throw new ApiError(404, 'User not found');
 * The central error handler turns it into a JSON response.
 */
class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details; // optional, e.g. list of validation errors
  }
}

module.exports = ApiError;
