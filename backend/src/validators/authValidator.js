import { body } from 'express-validator';

const MAX_PASSWORD_BYTES = 72; // bcrypt ignores anything beyond 72 bytes

const nameRule = (field, label) =>
  body(field)
    .isString().withMessage(`${label} is required.`).bail()
    .trim()
    .notEmpty().withMessage(`${label} is required.`).bail()
    .isLength({ max: 100 }).withMessage(`${label} must be at most 100 characters.`);

const optionalNameRule = (field, label) =>
  body(field)
    .optional()
    .isString().withMessage(`${label} must be text.`).bail()
    .trim()
    .notEmpty().withMessage(`${label} cannot be empty.`).bail()
    .isLength({ max: 100 }).withMessage(`${label} must be at most 100 characters.`);

const emailRule = () =>
  body('email')
    .isString().withMessage('Email is required.').bail()
    .trim()
    .toLowerCase()
    .notEmpty().withMessage('Email is required.').bail()
    .isEmail().withMessage('Please enter a valid email address.').bail()
    .isLength({ max: 255 }).withMessage('Email must be at most 255 characters.');

// Strength rules shared by registration and password change.
const passwordRule = (field, label) =>
  body(field)
    .isString().withMessage(`${label} is required.`).bail()
    .isLength({ min: 8 }).withMessage(`${label} must be at least 8 characters long.`).bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES)
    .withMessage(`${label} is too long (maximum 72 characters).`).bail()
    .matches(/[a-z]/).withMessage(`${label} must contain a lowercase letter.`).bail()
    .matches(/[A-Z]/).withMessage(`${label} must contain an uppercase letter.`).bail()
    .matches(/\d/).withMessage(`${label} must contain a number.`);

export const registerValidation = [
  nameRule('firstName', 'First name'),
  nameRule('lastName', 'Last name'),
  emailRule(),
  passwordRule('password', 'Password'),
];

export const loginValidation = [
  emailRule(),
  body('password')
    .isString().withMessage('Password is required.').bail()
    .notEmpty().withMessage('Password is required.').bail()
    .isLength({ max: 128 }).withMessage('Password is too long.'),
];

// Own profile: names only. At least one is required. Email and role cannot be changed.
export const updateProfileValidation = [
  body('firstName')
    .custom((value, { req }) =>
      ['firstName', 'lastName'].some((field) => req.body?.[field] !== undefined)
    )
    .withMessage('Provide at least one field to update.'),
  optionalNameRule('firstName', 'First name'),
  optionalNameRule('lastName', 'Last name'),
];

export const changePasswordValidation = [
  body('currentPassword')
    .isString().withMessage('Current password is required.').bail()
    .notEmpty().withMessage('Current password is required.').bail()
    .isLength({ max: 128 }).withMessage('Current password is too long.'),
  passwordRule('newPassword', 'New password'),
];