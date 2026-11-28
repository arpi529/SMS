const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new AppError(400, errors.array().map((error) => error.msg).join(', ')));
  }

  return next();
}

module.exports = validateRequest;
