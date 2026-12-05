import { body, query } from 'express-validator';
import { registerValidation } from './authValidator.js';

// Roles an admin may assign through the API. Admins are created via the seed script only.
export const ASSIGNABLE_ROLES = ['teacher', 'student'];

const UPDATABLE_FIELDS = ['firstName', 'lastName', 'email'];

const notRepeated = (value) => !Array.isArray(value);

export const createUserValidation = [
  ...registerValidation, // firstName, lastName, email, password (same rules as registration)
  body('role')
    .isString().withMessage('Role is required.').bail()
    .isIn(ASSIGNABLE_ROLES).withMessage('Role must be either teacher or student.'),
];

export const listUsersValidation = [
  query('role')
    .custom(notRepeated).withMessage('role must be provided only once.').bail()
    .isString().withMessage('role is required (admin, teacher or student).').bail()
    .isIn(['admin', 'teacher', 'student']).withMessage('role must be admin, teacher or student.'),
  query('active')
    .optional()
    .custom(notRepeated).withMessage('active must be provided only once.').bail()
    .isIn(['true', 'false']).withMessage('active must be true or false.'),
  query('search')
    .optional()
    .custom(notRepeated).withMessage('search must be provided only once.').bail()
    .isString().withMessage('search must be text.').bail()
    .isLength({ max: 100 }).withMessage('search must be at most 100 characters.'),
  query('page')
    .optional()
    .custom(notRepeated).withMessage('page must be provided only once.').bail()
    .isInt({ min: 1, max: 100000 }).withMessage('page must be a whole number of 1 or more.'),
  query('limit')
    .optional()
    .custom(notRepeated).withMessage('limit must be provided only once.').bail()
    .isInt({ min: 1, max: 50 }).withMessage('limit must be a whole number from 1 to 50.'),
];

const optionalName = (field, label) =>
  body(field)
    .optional()
    .isString().withMessage(`${label} must be text.`).bail()
    .trim()
    .notEmpty().withMessage(`${label} cannot be empty.`).bail()
    .isLength({ max: 100 }).withMessage(`${label} must be at most 100 characters.`);

const optionalEmail = () =>
  body('email')
    .optional()
    .isString().withMessage('Email must be text.').bail()
    .trim()
    .toLowerCase()
    .notEmpty().withMessage('Email cannot be empty.').bail()
    .isEmail().withMessage('Please enter a valid email address.').bail()
    .isLength({ max: 255 }).withMessage('Email must be at most 255 characters.');

// Any subset of firstName, lastName, email. At least one is required. Role cannot be changed.
export const updateUserValidation = [
  body('firstName')
    .custom((value, { req }) => UPDATABLE_FIELDS.some((field) => req.body?.[field] !== undefined))
    .withMessage('Provide at least one field to update.'),
  optionalName('firstName', 'First name'),
  optionalName('lastName', 'Last name'),
  optionalEmail(),
];

export const setUserStatusValidation = [
  body('isActive').isBoolean({ strict: true }).withMessage('isActive must be true or false.'),
];