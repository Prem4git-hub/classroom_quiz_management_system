import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import {
  createUserValidation,
  listUsersValidation,
  updateUserValidation,
  setUserStatusValidation,
} from '../validators/userValidator.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

// Every user route is admin only.
router.use(authenticate, authorize('admin'));

router.get('/', listUsersValidation, validate, userController.listUsers);
router.get('/:id', userController.getUser);
router.post('/', createUserValidation, validate, userController.createUser);
router.put('/:id', updateUserValidation, validate, userController.updateUser);
router.patch('/:id/status', setUserStatusValidation, validate, userController.setUserStatus);
router.delete('/:id', userController.deleteUser);

export default router;