import { body, query  } from 'express-validator';
import { registerValidation } from './authValidator.js';

// Roles an admin may assign through the API. Admins are created via the seed script only.
export const ASSIGNABLE_ROLES = ['teacher', 'student'];

export const createUserValidation = [
  ...registerValidation, // firstName, lastName, email, password (same rules as registration)
  body('role')
    .isString().withMessage('Role is required.').bail()
    .isIn(ASSIGNABLE_ROLES).withMessage('Role must be either teacher or student.'),
];


export const listUsersValidation = [
  query('role')
    .isString().withMessage('role is required (admin, teacher or student).').bail()
    .isIn(['admin', 'teacher', 'student']).withMessage('role must be admin, teacher or student.'),
  query('active')
    .optional()
    .isIn(['true', 'false']).withMessage('active must be true or false.'),
];