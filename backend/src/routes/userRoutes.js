import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { createUserValidation, listUsersValidation } from '../validators/userValidator.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

// Admin only
router.get('/', authenticate, authorize('admin'), listUsersValidation, validate, userController.listUsers);
router.post('/', authenticate, authorize('admin'), createUserValidation, validate, userController.createUser);

export default router;