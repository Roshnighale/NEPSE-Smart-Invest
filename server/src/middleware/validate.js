/*
 * Runs after express-validator rules. If any rule failed, responds with 400
 * and a list of { field, message } so the frontend can show them under inputs.
 */
const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }));
  next(new ApiError(400, errors[0].message, errors));
}

module.exports = validate;
