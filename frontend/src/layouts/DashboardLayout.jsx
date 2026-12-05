import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar.jsx';
import Sidebar from '../components/common/Sidebar.jsx';

export default function DashboardLayout({ navItems }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Escape closes the mobile menu.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <Navbar isMenuOpen={isMenuOpen} onMenuClick={() => setIsMenuOpen((open) => !open)} />

      <div className="flex flex-1">
        <Sidebar items={navItems} isOpen={isMenuOpen} onNavigate={() => setIsMenuOpen(false)} />

        {isMenuOpen && (
          <div
            className="fixed inset-0 top-14 z-30 bg-black/30 md:hidden"
            onClick={() => setIsMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}