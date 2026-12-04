import * as userService from '../services/userService.js';
import { sendSuccess } from '../utils/responseHelper.js';

export const createUser = async (req, res) => {
  const { firstName, lastName, email, password, role } = req.body;

  const user = await userService.createUser({ firstName, lastName, email, password, role });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'User created successfully',
    data: { user },
  });
};