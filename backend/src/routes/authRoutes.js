import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { registerValidation, loginValidation } from '../validators/authValidator.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import { loginLimiter, registerLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public
router.post('/register', registerLimiter, registerValidation, validate, authController.register);
router.post('/login', loginLimiter, loginValidation, validate, authController.login);

// Requires a valid token
router.get('/me', authenticate, authController.getMe);
router.post('/logout', authenticate, authController.logout);

export default router;