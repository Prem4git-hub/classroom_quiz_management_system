import { AppError } from '../utils/AppError.js';
import { sendError } from '../utils/responseHelper.js';

// Runs when no route matched the request.
export const notFoundHandler = (req, res) => {
  return sendError(res, { statusCode: 404, message: 'Resource not found.' });
};

// Global error handler. Express recognises it by the 4 parameters, so keep "next" even if unused.
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Malformed JSON in the request body
  if (err.type === 'entity.parse.failed') {
    return sendError(res, { statusCode: 400, message: 'Invalid JSON in request body.' });
  }

  // Expected errors thrown on purpose by our own code
  if (err instanceof AppError) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors,
    });
  }

  // Unexpected errors: log details on the server only, send a generic message to the client
  console.error('Unexpected error:', err);
  return sendError(res, {
    statusCode: 500,
    message: 'Something went wrong. Please try again.',
  });
};