import { body } from 'express-validator';
import { isUuid } from '../utils/isUuid.js';

const NAME_MAX = 150;
const DESCRIPTION_MAX = 2000;
const UPDATABLE_FIELDS = ['name', 'description', 'isActive'];

const nameRule = ({ required }) => {
  let chain = body('name');
  if (!required) chain = chain.optional();

  return chain
    .isString().withMessage('Subject name is required.').bail()
    .trim()
    .notEmpty().withMessage('Subject name is required.').bail()
    .isLength({ max: NAME_MAX }).withMessage(`Subject name must be at most ${NAME_MAX} characters.`);
};

// null is allowed (it clears the description); a missing field is simply skipped.
const descriptionRule = () =>
  body('description')
    .optional({ values: 'null' })
    .isString().withMessage('Description must be text.').bail()
    .trim()
    .isLength({ max: DESCRIPTION_MAX })
    .withMessage(`Description must be at most ${DESCRIPTION_MAX} characters.`);

export const createSubjectValidation = [nameRule({ required: true }), descriptionRule()];

export const updateSubjectValidation = [
  body('name')
    .custom((value, { req }) => UPDATABLE_FIELDS.some((field) => req.body?.[field] !== undefined))
    .withMessage('Provide at least one field to update.'),
  nameRule({ required: false }),
  descriptionRule(),
  body('isActive')
    .optional()
    .isBoolean({ strict: true }).withMessage('isActive must be true or false.'),
];

export const setTeachersValidation = [
  body('teacherIds')
    .isArray({ max: 200 }).withMessage('teacherIds must be a list of at most 200 teacher ids.'),
  body('teacherIds.*')
    .custom((value) => isUuid(value)).withMessage('Each teacher id must be a valid id.'),
];