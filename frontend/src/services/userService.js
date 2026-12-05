import api from './api.js';

// All teachers, active and deactivated (the backend requires the role filter).
export const listTeachers = async () => {
  const response = await api.get('/users', { params: { role: 'teacher' } });
  return response.data.data.users;
};