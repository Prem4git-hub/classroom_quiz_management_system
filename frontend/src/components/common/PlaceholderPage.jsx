import { useAuth } from '../../hooks/useAuth.js';
import PageTitle from './PageTitle.jsx';

export default function PlaceholderPage({ title }) {
  const { user } = useAuth();

  return (
    <div>
      <PageTitle title={title} />
      <div className="space-y-1 rounded-xl bg-white p-6 text-sm text-slate-700 shadow-sm">
        <p>
          Welcome, {user?.firstName} {user?.lastName}.
        </p>
        <p className="font-mono">
          email: {user?.email} | role: {user?.role}
        </p>
        <p className="pt-2 text-slate-500">The dashboard content will be built in a later phase.</p>
      </div>
    </div>
  );
}