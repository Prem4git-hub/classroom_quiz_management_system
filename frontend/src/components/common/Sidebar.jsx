import { NavLink } from 'react-router-dom';

export default function Sidebar({ items, isOpen, onNavigate }) {
  const positionClass = isOpen ? 'translate-x-0' : '-translate-x-full';

  return (
    <aside
      id="sidebar"
      className={`fixed bottom-0 left-0 top-14 z-40 w-64 transform border-r border-slate-200 bg-white transition-transform md:static md:z-auto md:w-60 md:shrink-0 md:translate-x-0 ${positionClass}`}
    >
      <nav aria-label="Main navigation" className="space-y-1 p-3">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `block rounded-lg px-3 py-2 text-sm font-medium ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}