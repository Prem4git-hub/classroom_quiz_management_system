# AI Context (give this file + ARCHITECTURE.md + PROJECT_RULES to a new chat)

## Working style
- Manual development in VS Code (the assistant cannot touch my files).
- One small task at a time: exact file path, complete code, commands, expected output, how to test. Then WAIT for my confirmation.
- I am on Windows + PowerShell. Create files with `New-Item -ItemType File -Force <path>` to avoid wrong-folder mistakes.
- Never ask me to paste secrets or passwords. Refer to them as YOUR_PASSWORD.
- Do not change architecture or add dependencies without asking.
- Project lives in C:\dev\classroom-quiz-management-system (NOT in OneDrive).
- `psql -c "a; b;"` runs statements separately: an error in one does not undo earlier ones.
- Temporary test scripts (`tmp-test-*.js`) are created, run and deleted; they clean up after themselves.

## Stack (installed)
- Node v24, npm 11. Backend: Express 5, pg (no ORM), bcrypt, jsonwebtoken, cors, express-validator. ES Modules.
- Frontend: React 19, Vite 8, Tailwind v4 (@tailwindcss/vite), Axios, React Router v6, ESLint.
- Database: PostgreSQL, database `classroom_quiz`. psql may need `$env:Path += ";C:\Program Files\PostgreSQL\<ver>\bin"`.
- Ports: API 5000, frontend 5173 (strictPort). Backend `.env`: DATABASE_URL (special chars URL-encoded, e.g. @ = %40), JWT_SECRET, JWT_EXPIRES_IN, CORS_ORIGIN, SEED_* values.

## Backend conventions
- Layers: routes -> middleware -> controller -> service -> repository -> database. No business logic in controllers; no SQL outside repositories.
- Responses: `sendSuccess` / `sendError` -> `{ success, message, data }` or `{ success, message, errors }`.
- Expected failures: `throw new AppError(message, statusCode, errors)`; global errorHandler formats them.
- Route order: authenticate -> authorize(...roles) -> validators -> validate -> controller.
- Repositories return camelCase objects; `passwordHash` only from `findByEmail`.
- DB is snake_case, emails stored lowercase (CHECK constraint).
- Validate ids with `utils/isUuid.js` in services (malformed id -> 404, never a database error).
- Update endpoints accept partial bodies: undefined fields keep their current value.
- Many-to-many links are replaced as a whole in one SQL statement (see `setTeachers`).
- User deletion relies on foreign keys: a 23503 error becomes a 409 "deactivate instead" message, so new tables that reference users automatically protect historical data.
- Query-string values are validated in validators and converted in the controller (Express 5 rebuilds req.query on every access).
- Admin accounts are never changed through the user API (service rule); they come from `npm run seed`.
- Enrolment: students are enrolled in SUBJECTS (`subject_students`). Admin manages any subject; a teacher only subjects assigned to them (`loadSubjectForEnrollment` in subjectService). Only active students can be newly enrolled. Teachers must search with 2+ characters to see enrolment candidates.
- Route order matters: `/subjects/mine` is registered before `/subjects/:id`.
- PHASE 6 MUST: a student sees/starts only PUBLISHED tests whose subject is ACTIVE, whose student is ENROLLED, and that are inside the availability window; re-check enrolment on the server when starting an attempt. A student un-enrolled mid-exam may still submit that attempt but cannot start a new one.
- Use `utils/likePattern.js` (`toLikePattern`) for every user-typed search (% and _ are plain text).

## Frontend conventions
- `services/api.js`: single Axios instance, token interceptor, global 401 handling, `getApiError()` helper, `tokenStorage`.
- `AuthContext` + `useAuth()` for session; guards: GuestRoute, ProtectedRoute, RoleRoute in `routes/AppRoutes.jsx`.
- Role homes: /admin, /teacher, /student (placeholders for now).
- Data pages use `hooks/useApi.js` (data, error, isLoading, reload). Pass a stable fetcher (module-level function or useCallback).
- Always handle loading, error (ErrorMessage + retry) and empty (EmptyState) states.
- Dialogs: `components/common/Modal.jsx` (reusable frame), `ConfirmModal.jsx` (destructive actions; Cancel focused first).
- Layout: `layouts/DashboardLayout.jsx` with `NAV_ITEMS` from `utils/constants.js`; add new pages as nested routes in `routes/AppRoutes.jsx`.
- Service files unwrap `response.data.data.<key>`; components map errors with `getApiError()`.
- `components/users/UsersManager.jsx` is the shared list/management screen for teachers and students (pass role, title, singular, plural).
- Filter changes reset paging by deriving the page from a filter key (no effect-driven state resets).
- `SubjectStudentsModal` serves both admin (Subjects page) and teacher (My subjects page); the teacher-only rules are enforced by the backend and mirrored in the UI.
- `Modal` has a `size` prop ('md' default, 'lg' for wide dialogs).

## Auth rules
- Public registration = student only. Admins come from the seed script; admins create teachers via POST /api/users.
- JWT payload: userId, email, role. Token in localStorage key `quiz_auth_token`.
- Sessions: a token is valid only if the user exists, is active, and the token was issued at or after users.password_changed_at. Changing a password ends all other sessions and returns a fresh token (signed with iat = the database's change time).
- Wrong "current password" returns 422 (not 401) so the frontend does not treat it as an expired session.
- Lost admin password: delete the admin row (`DELETE FROM users WHERE email = '<seed admin email>' AND role = 'admin'`), set SEED_ADMIN_PASSWORD in backend/.env, run `npm run seed`. Never edit password_hash by hand.
- If an admin or seeded teacher changes their password in the app, update backend/.env or the test scripts will fail to log in.

## Current status
See IMPLEMENTATION_TRACKER.md.