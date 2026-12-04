import { useAuth } from '../../hooks/useAuth.js';
import Button from '../ui/Button.jsx';

export default function PlaceholderPage({ title }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="space-y-3 rounded-xl bg-white p-6 text-center shadow-md">
        <h1 className="text-xl font-bold text-indigo-600">{title}</h1>
        <p className="text-sm text-slate-700">
          Welcome, {user?.firstName} {user?.lastName}
        </p>
        <p className="font-mono text-sm text-slate-700">
          email: {user?.email} | role: {user?.role}
        </p>
        <Button variant="secondary" onClick={logout}>
          Logout
        </Button>
      </div>
    </div>
  );
}