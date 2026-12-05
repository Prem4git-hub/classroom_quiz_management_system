# Implementation Tracker

Last updated: 2026-12-04

## Phase 1: Authentication & Authorization

Status: FUNCTIONALLY COMPLETE (hardening tasks A–C pending, see below)

### Backend
- [x] Project setup, dependencies
- [x] Environment config (.env, env.js validation)
- [x] Express app, response helper, AppError, error handler
- [x] PostgreSQL database + `users` table
- [x] Connection pool
- [x] Password (bcrypt, cost 12) and JWT helpers
- [x] User repository
- [x] Auth service (register, login, getCurrentUser)
- [x] Validators + validation middleware
- [x] Auth controller + routes (register, login, me, logout)
- [x] authenticate / authorize middleware
- [x] Seed script (admin + test teacher)
- [x] Admin-only POST /api/users (create teacher/student)

### Frontend
- [x] Vite + React + Tailwind v4 + Axios + React Router v6
- [x] Constants, Axios instance with interceptors
- [x] authService, AuthContext, useAuth (session restore, cross-tab logout, bfcache fix)
- [x] FormInput, FormError, Button, LoadingSpinner
- [x] Register page, Login page
- [x] ProtectedRoute, RoleRoute, AppRoutes
- [x] Placeholder role pages (to be replaced by real dashboards)

### Definition of Done (PROJECT_RULES section 33)
- [x] Backend logic, frontend UI, validation, authorization, error handling
- [x] Loading states handled
- [x] APIs and full workflow tested manually
- [ ] Git commit made
- [ ] Hardening tasks A, B, C completed

### Pending hardening (Task 22)
- [x] A: authenticate checks the user in the database (is_active, current role)
- [x] B: rate limiting on login/register (express-rate-limit)
- [x] C: security headers (helmet)

## Next phases
- [ ] Phase 2: User management (DEFERRED, to do later): list/search/filter users, edit, activate/deactivate, delete rules, ManageStudents / ManageTeachers pages. Admin password reset intentionally NOT included.
- [ ] Phase 3: Subjects (IN PROGRESS)
- [ ] Phase 4: Tests
- [ ] Phase 5: Questions and options
- [ ] Phase 6: Attempts, timer, grading, results
- [ ] Phase 7: Dashboards and analytics

## Deviations from ARCHITECTURE.md (all approved/confirmed in chat)
- Seed accounts use `backend/scripts/seedUsers.js` (reads passwords from .env) instead of `database/seed/001_seed_admin.sql`, because SQL cannot hash passwords and a committed hash would be a known login.
- Added `GET /api/auth/me` (session restore after refresh).
- Added admin-only `POST /api/users` (create teachers/students).
- Public registration always creates students; role is never read from the request.
- Tailwind v4 has no `tailwind.config.js` (configured via `@tailwindcss/vite` and CSS).
- Added `AppError` utility class; backend uses ES Modules; Node's built-in `--env-file` replaces dotenv.
- `001_initial_schema.sql` currently contains only the `users` table; other tables are added per phase.