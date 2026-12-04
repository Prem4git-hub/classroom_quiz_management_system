// Base URL of the backend API (from frontend/.env). Falls back to local development.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// localStorage key where the JWT is kept (ARCHITECTURE.md section 7.1).
export const TOKEN_KEY = 'quiz_auth_token';

export const ROLES = Object.freeze({
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
});

// Where each role lands after login (ARCHITECTURE.md section 4.3).
export const ROLE_HOME = Object.freeze({
  admin: '/admin',
  teacher: '/teacher',
  student: '/student',
});

export const ROUTES = Object.freeze({
  LOGIN: '/login',
  REGISTER: '/register',
});