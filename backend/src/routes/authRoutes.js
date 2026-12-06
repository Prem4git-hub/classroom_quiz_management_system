import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import {
  registerValidation,
  loginValidation,
  updateProfileValidation,
  changePasswordValidation,
} from '../validators/authValidator.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import { loginLimiter, registerLimiter, passwordChangeLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public
router.post('/register', registerLimiter, registerValidation, validate, authController.register);
router.post('/login', loginLimiter, loginValidation, validate, authController.login);

// Requires a valid token
router.get('/me', authenticate, authController.getMe);
router.put('/me', authenticate, updateProfileValidation, validate, authController.updateMe);
router.put(
  '/password',
  authenticate,
  passwordChangeLimiter,
  changePasswordValidation,
  validate,
  authController.changePassword
);
router.post('/logout', authenticate, authController.logout);

export default router;