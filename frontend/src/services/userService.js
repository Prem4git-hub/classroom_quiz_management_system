import api from './api.js';

// Returns { users } (no page given) or { users, pagination } (page and/or limit given).
export const getUsers = async ({ role, search, active, page, limit }) => {
  const response = await api.get('/users', {
    params: { role, search: search || undefined, active, page, limit },
  });
  return response.data.data;
};

// All teachers, active and deactivated (used by the subject teacher assignment dialog).
export const listTeachers = async () => {
  const { users } = await getUsers({ role: 'teacher' });
  return users;
};

export const createUser = async ({ firstName, lastName, email, password, role }) => {
  const response = await api.post('/users', { firstName, lastName, email, password, role });
  return response.data.data.user;
};

// "changes" may contain any of: firstName, lastName, email
export const updateUser = async (id, changes) => {
  const response = await api.put(`/users/${id}`, changes);
  return response.data.data.user;
};

export const setUserStatus = async (id, isActive) => {
  const response = await api.patch(`/users/${id}/status`, { isActive });
  return response.data.data.user;
};

export const deleteUser = async (id) => {
  await api.delete(`/users/${id}`);
};