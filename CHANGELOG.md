# Changelog

## [Unreleased]

### Added
- Authentication: register, login, logout, current-user endpoint.
- Role-based authorization (admin, teacher, student) on backend and frontend.
- Admin-only user creation (teachers and students).
- Seed script for the admin and a test teacher.
- Frontend: Register and Login pages, session restore, protected and role-based routes.
- Subjects: create, edit, activate/deactivate, delete (admin), read-only list for teachers.
- Assign teachers to subjects (admin).
- Dashboard layout with role-based navigation.
- User management: list with search, filter and paging; create, edit, activate/deactivate and delete teachers and students (admin).
- My profile page for every role: change your name and your password.
- Changing a password signs out all other sessions.
- Student enrolment in subjects (admin and assigned teachers); teacher "My subjects" page.