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

## Phase 2: User management (COMPLETE)

### Backend
- [x] User repository: search (name/email, % and _ treated as plain text), paging, update, status, delete
- [x] User service: only teacher/student accounts can be edited, deactivated or deleted; admin accounts are protected
- [x] Role cannot be changed (create a new account instead)
- [x] Email changes normalised and checked for duplicates; delete refused with a friendly message when related records exist
- [x] Endpoints: GET /api/users (optional paging), GET/PUT/DELETE /api/users/:id, PATCH /api/users/:id/status, POST /api/users
- [x] Own profile: PUT /api/auth/me (names only)
- [x] Change password: PUT /api/auth/password (current password required, must differ, per-user rate limit, ends all other sessions, returns a fresh token)
- [x] `users.password_changed_at` column; authenticate rejects tokens issued before it
- [x] Full permission and session test (20 endpoint rows x 4 roles + temporary-teacher lifecycle)

### Frontend
- [x] UsersManager shared component (search with debounce, status filter, paging, empty/error/loading states)
- [x] UserFormModal (create/edit), activate/deactivate/delete with confirmation
- [x] ManageTeachers and ManageStudents pages, sidebar links
- [x] My profile page for every role (names, read-only email/role, change password)

### Definition of Done
- [x] Loading, error and empty states handled
- [ ] Git commit for Phase 2 made
- [ ] Delete refusal for users with related records tested end to end (needs Phase 4)

### Known limits
- No forgot-password flow (admin has no in-app recovery; see AI_CONTEXT.md)
- Modal has no focus trap / scroll lock yet
## Phase 3: Subjects (COMPLETE)

### Backend
- [x] `subjects` table (unique name ignoring case, no blank names)
- [x] `subject_teachers` table (many-to-many, ON DELETE CASCADE)
- [x] Subject repository, service, validators, controller, routes
- [x] Teacher assignment: GET/PUT /api/subjects/:id/teachers (replace whole list, one atomic statement)
- [x] Minimal admin-only GET /api/users?role=teacher (for picking teachers)
- [x] Automated permission matrix test passed

### Frontend
- [x] DashboardLayout (Navbar, Sidebar, PageTitle), role-based nav (NAV_ITEMS)
- [x] useApi hook, ErrorMessage, EmptyState, Table, Badge, Modal, ConfirmModal, FormTextarea
- [x] ManageSubjects: list, create, edit, activate/deactivate, delete, teacher assignment

### Definition of Done
- [x] Loading, error and empty states handled
- [x] Git commit for Phase 3 made
- [x] Delete-subject-in-use rule tested (needs Phase 4: tests)

## Phase 3b: Student enrolment (IN PROGRESS)
Decisions: students are enrolled in SUBJECTS (a subject acts as a class); admin can enrol into any
subject, a teacher only into subjects assigned to them; students see only published tests of subjects
they are enrolled in; starting a test re-checks enrolment on the server; a student un-enrolled mid-exam
may still submit that attempt but cannot start new ones; a deactivated subject hides its tests.
Teachers never get the general student list: they search only while managing an assigned subject.

## Next phases
- [ ] Phase 2: User management (DEFERRED): list/search/filter, edit, activate/deactivate, delete rules, ManageStudents / ManageTeachers pages. Admin password reset intentionally NOT included.
- [ ] Phase 4: Tests (NEXT)
- [ ] Phase 5: Questions and options
- [ ] Phase 6: Attempts, timer, grading, results
- [ ] Phase 7: Dashboards and analytics
- [ ] Modal focus trap and scroll lock (small accessibility task)

## Deviations from ARCHITECTURE.md (all approved/confirmed in chat)
- Seed accounts use `backend/scripts/seedUsers.js` (reads passwords from .env) instead of `database/seed/001_seed_admin.sql`, because SQL cannot hash passwords and a committed hash would be a known login.
- Added `GET /api/auth/me` (session restore after refresh).
- Added admin-only `POST /api/users` (create teachers/students).
- Public registration always creates students; role is never read from the request.
- Tailwind v4 has no `tailwind.config.js` (configured via `@tailwindcss/vite` and CSS).
- Added `AppError` utility class; backend uses ES Modules; Node's built-in `--env-file` replaces dotenv.
- `001_initial_schema.sql` currently contains only the `users` table; other tables are added per phase.