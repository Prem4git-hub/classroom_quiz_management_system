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

## Phase 3b: Student enrolment (COMPLETE)

### Backend
- [x] `subject_students` table (many-to-many, ON DELETE CASCADE both ways)
- [x] Repository: enrolled students and candidates (search, paging, counts), add/remove, isTeacherAssigned, findAssignedToTeacher
- [x] Service: admin manages any subject; a teacher only subjects assigned to them (and active); only ACTIVE students can be newly enrolled; batches of 1-100 are all-or-nothing; teachers must type 2+ characters to see candidates
- [x] Endpoints: GET /api/subjects/mine, GET/POST /api/subjects/:id/students, GET /api/subjects/:id/students/candidates, DELETE /api/subjects/:id/students/:studentId
- [x] Permission and lifecycle test (7 endpoint rows x 5 actors + 29 lifecycle checks)

### Frontend
- [x] SubjectStudentsModal (Enrolled / Add students tabs, search, paging, selection kept across pages, max 100)
- [x] Admin: Students button on every subject row
- [x] Teacher: My subjects page with student counts

### Open
- [ ] Phase 6 must enforce enrolment on the server (student test list and starting an attempt)
- [ ] Task 47 (dialog focus trap and scroll lock) results not yet confirmed

## Phase 4: Tests (NEXT: draft management only)
Decisions: teachers create tests only for subjects assigned to them (and active); admin is read-only;
publishing is built in Phase 5 (needs questions; marks must add up to total_marks);
only drafts are editable; delete only when no attempts exist (otherwise archive);
only students enrolled in the test's subject can see a published test.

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