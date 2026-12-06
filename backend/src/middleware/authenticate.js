import { verifyToken } from '../utils/jwtHelper.js';
import * as userRepository from '../repositories/userRepository.js';
import { AppError } from '../utils/AppError.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SESSION_INVALID_MESSAGE = 'Your session is no longer valid. Please log in again.';

// Expects the header:  Authorization: Bearer <token>
export const authenticate = async (req, res, next) => {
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

  if (!UUID_PATTERN.test(String(payload.userId))) {
    throw new AppError(SESSION_INVALID_MESSAGE, 401);
  }

  // The database is the source of truth for "does this user still exist and are they active?"
  const user = await userRepository.findAuthStateById(payload.userId);

  if (!user || !user.isActive) {
    throw new AppError(SESSION_INVALID_MESSAGE, 401);
  }

  // A password change ends every session that started before it.
  if (user.passwordChangedAt) {
    const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
    if (!Number.isFinite(payload.iat) || payload.iat < changedAtSeconds) {
      throw new AppError(SESSION_INVALID_MESSAGE, 401);
    }
  }

  // Role comes from the database, so role changes apply immediately.
  req.user = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  next();
};