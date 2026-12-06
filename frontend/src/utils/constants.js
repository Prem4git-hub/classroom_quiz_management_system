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


// Sidebar links per role. Add items here as new pages are built.
export const NAV_ITEMS = Object.freeze({
  admin: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/teachers', label: 'Teachers' },
    { to: '/admin/students', label: 'Students' },
    { to: '/admin/subjects', label: 'Subjects' },
    { to: '/admin/profile', label: 'My profile' },
  ],
  teacher: [
    { to: '/teacher', label: 'Dashboard', end: true },
    { to: '/teacher/subjects', label: 'My subjects' },
    { to: '/teacher/profile', label: 'My profile' },
  ],
  student: [
    { to: '/student', label: 'Dashboard', end: true },
    { to: '/student/profile', label: 'My profile' },
  ],
});