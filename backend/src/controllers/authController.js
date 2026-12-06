import * as authService from '../services/authService.js';
import { sendSuccess } from '../utils/responseHelper.js';

export const register = async (req, res) => {
  const { firstName, lastName, email, password } = req.body;

  const user = await authService.register({ firstName, lastName, email, password });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful. Please log in.',
    data: { user },
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  const result = await authService.login({ email, password });

  return sendSuccess(res, {
    message: 'Login successful',
    data: result, // { token, user }
  });
};

export const getMe = async (req, res) => {
  const user = await authService.getCurrentUser(req.user.userId);

  return sendSuccess(res, {
    message: 'Current user retrieved successfully',
    data: { user },
  });
};

// JWTs are stateless: the server has nothing to delete. The client discards the token.
export const logout = async (req, res) => {
  return sendSuccess(res, { message: 'Logged out successfully' });
};

export const updateMe = async (req, res) => {
  const { firstName, lastName } = req.body;

  const user = await authService.updateProfile(req.user.userId, { firstName, lastName });

  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: { user },
  });
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const result = await authService.changePassword(req.user.userId, { currentPassword, newPassword });

  return sendSuccess(res, {
    message: 'Password changed successfully. Your other sessions have been signed out.',
    data: result, // { token, user }
  });
};
