import api from './api.js';

// Returns the created user. Public registration always creates a student.
export const register = async ({ firstName, lastName, email, password }) => {
  const response = await api.post('/auth/register', { firstName, lastName, email, password });
  return response.data.data.user;
};

// Returns { token, user }.
export const login = async ({ email, password }) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data.data;
};

// Returns the user behind the stored token.
export const getMe = async () => {
  const response = await api.get('/auth/me');
  return response.data.data.user;
};

export const logout = async () => {
  await api.post('/auth/logout');
};