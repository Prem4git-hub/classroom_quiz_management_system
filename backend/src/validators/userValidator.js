import { body } from 'express-validator';
import { registerValidation } from './authValidator.js';

// Roles an admin may assign through the API. Admins are created via the seed script only.
export const ASSIGNABLE_ROLES = ['teacher', 'student'];

export const createUserValidation = [
  ...registerValidation, // firstName, lastName, email, password (same rules as registration)
  body('role')
    .isString().withMessage('Role is required.').bail()
    .isIn(ASSIGNABLE_ROLES).withMessage('Role must be either teacher or student.'),
];