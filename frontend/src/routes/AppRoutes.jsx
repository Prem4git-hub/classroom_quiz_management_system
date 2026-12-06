import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import RoleRoute from './RoleRoute.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import RegisterPage from '../pages/auth/RegisterPage.jsx';
import AdminDashboard from '../pages/admin/AdminDashboard.jsx';
import ManageSubjects from '../pages/admin/ManageSubjects.jsx';
import TeacherDashboard from '../pages/teacher/TeacherDashboard.jsx';
import StudentDashboard from '../pages/student/StudentDashboard.jsx';
import { NAV_ITEMS, ROLES, ROLE_HOME, ROUTES } from '../utils/constants.js';
import ManageTeachers from '../pages/admin/ManageTeachers.jsx';
import ManageStudents from '../pages/admin/ManageStudents.jsx';
import ProfilePage from '../pages/shared/ProfilePage.jsx';
import MySubjects from '../pages/teacher/MySubjects.jsx';

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100">
      <LoadingSpinner size="lg" label="Checking your session..." />
    </div>
  );
}

// Login/register pages: logged-in users are sent to their own area instead.
function GuestRoute() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) return <FullPageLoader />;

  const home = isAuthenticated && user ? ROLE_HOME[user.role] : null;
  if (home) return <Navigate to={home} replace />;

  return <Outlet />;
}

// "/" and unknown URLs: go to your own area, or to login if logged out.
function HomeRedirect() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) return <FullPageLoader />;

  const home = isAuthenticated && user ? ROLE_HOME[user.role] : null;
  return <Navigate to={home || ROUTES.LOGIN} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
          <Route path="/admin" element={<DashboardLayout navItems={NAV_ITEMS.admin} />}>
            <Route index element={<AdminDashboard />} />
            <Route path="subjects" element={<ManageSubjects />} />
            <Route path="teachers" element={<ManageTeachers />} />
            <Route path="students" element={<ManageStudents />} />
                        <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={[ROLES.TEACHER]} />}>
          <Route path="/teacher" element={<DashboardLayout navItems={NAV_ITEMS.teacher} />}>
            <Route index element={<TeacherDashboard />} />
                          <Route path="subjects" element={<MySubjects />} />    
                        <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/teacher" replace />} />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={[ROLES.STUDENT]} />}>
          <Route path="/student" element={<DashboardLayout navItems={NAV_ITEMS.student} />}>
            <Route index element={<StudentDashboard />} />
                        <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/student" replace />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}