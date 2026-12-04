import { verifyToken } from '../utils/jwtHelper.js';
import { AppError } from '../utils/AppError.js';

// Expects the header:  Authorization: Bearer <token>
export const authenticate = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const token = header.slice('Bearer '.length).trim();

  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  // Throws a 401 AppError if the token is invalid, tampered with, or expired.
  const payload = verifyToken(token);

  req.user = {
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
  };

  next();
};