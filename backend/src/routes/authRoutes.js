import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { registerValidation, loginValidation } from '../validators/authValidator.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';


const router = Router();

router.post('/register', registerValidation, validate, authController.register);
router.post('/login', loginValidation, validate, authController.login);

router.get('/me', authenticate, authController.getMe);
router.post('/logout', authenticate, authController.logout);


export default router;