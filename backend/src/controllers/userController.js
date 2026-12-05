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

// Query values arrive as text. They were validated already, so converting is safe here.
export const listUsers = async (req, res) => {
  const { role, search, active, page, limit } = req.query;

  const result = await userService.searchUsers({
    role,
    search,
    isActive: active === undefined ? undefined : active === 'true',
    page: page === undefined ? undefined : Number(page),
    limit: limit === undefined ? undefined : Number(limit),
  });

  return sendSuccess(res, {
    message: 'Users retrieved successfully',
    data: result, // { users } or { users, pagination }
  });
};

export const getUser = async (req, res) => {
  const user = await userService.getUser(req.params.id);

  return sendSuccess(res, {
    message: 'User retrieved successfully',
    data: { user },
  });
};

export const updateUser = async (req, res) => {
  const { firstName, lastName, email } = req.body;

  const user = await userService.updateUser(req.params.id, { firstName, lastName, email });

  return sendSuccess(res, {
    message: 'User updated successfully',
    data: { user },
  });
};

export const setUserStatus = async (req, res) => {
  const user = await userService.setUserStatus(req.params.id, req.body.isActive);

  return sendSuccess(res, {
    message: user.isActive ? 'User activated successfully' : 'User deactivated successfully',
    data: { user },
  });
};

export const deleteUser = async (req, res) => {
  await userService.deleteUser(req.params.id);

  return sendSuccess(res, { message: 'User deleted successfully' });
};