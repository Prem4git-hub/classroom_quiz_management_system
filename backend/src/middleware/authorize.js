import { AppError } from '../utils/AppError.js';

// Usage in a route:  authenticate, authorize('teacher', 'admin'), controller
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError('You are not authorized to perform this action.', 403);
    }

    next();
  };
};