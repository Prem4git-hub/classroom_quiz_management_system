import { useAuth } from '../../hooks/useAuth.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';

export default function Navbar({ onMenuClick, isMenuOpen }) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Toggle menu"
          aria-expanded={isMenuOpen}
          aria-controls="sidebar"
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <span className="text-sm font-semibold text-indigo-600">Classroom Quiz System</span>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-slate-700 sm:inline">
          {user?.firstName} {user?.lastName}
        </span>
        <Badge variant="primary">
          <span className="capitalize">{user?.role}</span>
        </Badge>
        <Button variant="secondary" onClick={logout}>
          Logout
        </Button>
      </div>
    </header>
  );
}