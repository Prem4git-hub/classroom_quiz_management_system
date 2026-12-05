import { Router } from 'express';
import * as subjectController from '../controllers/subjectController.js';
import {
  createSubjectValidation,
  updateSubjectValidation,
  setTeachersValidation,
} from '../validators/subjectValidator.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

// Every subject route requires a logged-in user.
router.use(authenticate);

// Read: admin and teacher (teachers only see active subjects, enforced in the service)
router.get('/', authorize('admin', 'teacher'), subjectController.listSubjects);
router.get('/:id', authorize('admin', 'teacher'), subjectController.getSubject);

// Write: admin only
router.post('/', authorize('admin'), createSubjectValidation, validate, subjectController.createSubject);
router.put('/:id', authorize('admin'), updateSubjectValidation, validate, subjectController.updateSubject);
router.delete('/:id', authorize('admin'), subjectController.deleteSubject);

// Teacher assignment: admin only
router.get('/:id/teachers', authorize('admin'), subjectController.getSubjectTeachers);
router.put(
  '/:id/teachers',
  authorize('admin'),
  setTeachersValidation,
  validate,
  subjectController.setSubjectTeachers
);

export default router;