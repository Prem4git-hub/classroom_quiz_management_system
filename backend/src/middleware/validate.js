import { validationResult } from 'express-validator';
import { AppError } from '../utils/AppError.js';

// Place AFTER the validation rules in a route. Stops the request if any rule failed.
export const validate = (req, res, next) => {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const errors = result
    .array({ onlyFirstError: true })
    .map((error) => ({ field: error.path, message: error.msg }));

  return next(new AppError('Validation failed. Please check your input.', 422, errors));
};