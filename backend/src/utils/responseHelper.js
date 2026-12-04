// Standard API response builders (see ARCHITECTURE.md, "Standard Response Envelope").

export const sendSuccess = (
  res,
  { statusCode = 200, message = 'Operation completed successfully', data = null } = {}
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const sendError = (
  res,
  { statusCode = 500, message = 'Something went wrong. Please try again.', errors = [] } = {}
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};