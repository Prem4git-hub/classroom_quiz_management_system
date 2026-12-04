import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { ROLE_HOME, ROUTES } from '../utils/constants.js';

// Usage: <Route element={<RoleRoute allowedRoles={['admin']} />}> ...child routes... </Route>
export default function RoleRoute({ allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_HOME[user.role] || ROUTES.LOGIN} replace />;
  }

  return <Outlet />;
}