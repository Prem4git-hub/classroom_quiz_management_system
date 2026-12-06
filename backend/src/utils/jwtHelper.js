import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

const ALGORITHM = 'HS256';

// Payload follows ARCHITECTURE.md section 7.2: userId, email, role (+ iat/exp added automatically).
// "issuedAt" (seconds) is only for the token created right after a password change.
export const signToken = ({ userId, email, role, issuedAt }) => {
  const payload = { userId, email, role };
  if (issuedAt) payload.iat = issuedAt;

  return jwt.sign(payload, env.jwtSecret, {
    algorithm: ALGORITHM,
    expiresIn: env.jwtExpiresIn,
  });
};

// Returns the decoded payload, or throws a 401 AppError.
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, env.jwtSecret, { algorithms: [ALGORITHM] });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new AppError('Your session has expired. Please log in again.', 401);
    }
    throw new AppError('Invalid authentication token.', 401);
  }
};