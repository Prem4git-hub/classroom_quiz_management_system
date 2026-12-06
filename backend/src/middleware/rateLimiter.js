import rateLimit from 'express-rate-limit';
import { sendError } from '../utils/responseHelper.js';

// Tune these numbers here. Many students may share one school IP, so keep them generous.
const LOGIN_FAILURES_PER_WINDOW = 20;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const REGISTRATIONS_PER_WINDOW = 50;
const REGISTER_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const createLimiter = ({ windowMs, limit, message, skipSuccessfulRequests = false }) =>
  rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests, // when true, only failed requests (status 400 and above) are counted
    standardHeaders: true,  // sends RateLimit-* and Retry-After headers
    legacyHeaders: false,
    handler: (req, res) => sendError(res, { statusCode: 429, message }),
  });

export const loginLimiter = createLimiter({
  windowMs: LOGIN_WINDOW_MS,
  limit: LOGIN_FAILURES_PER_WINDOW,
  skipSuccessfulRequests: true,
  message: 'Too many failed login attempts. Please try again in 15 minutes.',
});

export const registerLimiter = createLimiter({
  windowMs: REGISTER_WINDOW_MS,
  limit: REGISTRATIONS_PER_WINDOW,
  message: 'Too many registration attempts. Please try again later.',
});

// Wrong "current password" guesses while logged in. Counted per user, failures only.
export const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.userId ?? 'unknown',
  handler: (req, res) =>
    sendError(res, {
      statusCode: 429,
      message: 'Too many failed attempts. Please try again in 15 minutes.',
    }),
});