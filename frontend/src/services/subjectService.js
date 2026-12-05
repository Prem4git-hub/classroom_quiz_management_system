import api from './api.js';

export const getSubjects = async () => {
  const response = await api.get('/subjects');
  return response.data.data.subjects;
};

export const getSubject = async (id) => {
  const response = await api.get(`/subjects/${id}`);
  return response.data.data.subject;
};

export const createSubject = async ({ name, description }) => {
  const response = await api.post('/subjects', { name, description });
  return response.data.data.subject;
};

// "changes" may contain any of: name, description, isActive
export const updateSubject = async (id, changes) => {
  const response = await api.put(`/subjects/${id}`, changes);
  return response.data.data.subject;
};

export const deleteSubject = async (id) => {
  await api.delete(`/subjects/${id}`);
};

export const getSubjectTeachers = async (id) => {
  const response = await api.get(`/subjects/${id}/teachers`);
  return response.data.data.teachers;
};

// Replaces the subject's whole teacher list.
export const setSubjectTeachers = async (id, teacherIds) => {
  const response = await api.put(`/subjects/${id}/teachers`, { teacherIds });
  return response.data.data.teachers;
};