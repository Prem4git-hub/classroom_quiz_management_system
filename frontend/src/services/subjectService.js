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

// ---- Student enrolment ----

// Returns { students, pagination }.
export const getEnrolledStudents = async (id, { search, page, limit }) => {
  const response = await api.get(`/subjects/${id}/students`, {
    params: { search: search || undefined, page, limit },
  });
  return response.data.data;
};

// Active students who are not enrolled yet. Returns { students, pagination }.
export const getEnrollmentCandidates = async (id, { search, page, limit }) => {
  const response = await api.get(`/subjects/${id}/students/candidates`, {
    params: { search: search || undefined, page, limit },
  });
  return response.data.data;
};

// Returns { added, requested }.
export const enrollStudents = async (id, studentIds) => {
  const response = await api.post(`/subjects/${id}/students`, { studentIds });
  return response.data.data;
};

export const unenrollStudent = async (id, studentId) => {
  await api.delete(`/subjects/${id}/students/${studentId}`);
};

// A teacher's active assigned subjects, each with a studentCount.
export const getMySubjects = async () => {
  const response = await api.get('/subjects/mine');
  return response.data.data.subjects;
};