import { body } from 'express-validator';

const MAX_PASSWORD_BYTES = 72; // bcrypt ignores anything beyond 72 bytes

const nameRule = (field, label) =>
  body(field)
    .isString().withMessage(`${label} is required.`).bail()
    .trim()
    .notEmpty().withMessage(`${label} is required.`).bail()
    .isLength({ max: 100 }).withMessage(`${label} must be at most 100 characters.`);

const emailRule = () =>
  body('email')
    .isString().withMessage('Email is required.').bail()
    .trim()
    .toLowerCase()
    .notEmpty().withMessage('Email is required.').bail()
    .isEmail().withMessage('Please enter a valid email address.').bail()
    .isLength({ max: 255 }).withMessage('Email must be at most 255 characters.');

export const registerValidation = [
  nameRule('firstName', 'First name'),
  nameRule('lastName', 'Last name'),
  emailRule(),
  body('password')
    .isString().withMessage('Password is required.').bail()
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long.').bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES)
    .withMessage('Password is too long (maximum 72 characters).').bail()
    .matches(/[a-z]/).withMessage('Password must contain a lowercase letter.').bail()
    .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter.').bail()
    .matches(/\d/).withMessage('Password must contain a number.'),
];

export const loginValidation = [
  emailRule(),
  body('password')
    .isString().withMessage('Password is required.').bail()
    .notEmpty().withMessage('Password is required.').bail()
    .isLength({ max: 128 }).withMessage('Password is too long.'),
];