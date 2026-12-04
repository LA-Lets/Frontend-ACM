import { useState } from 'react';
import { Navigate, Outlet } from '@tanstack/react-router';
import { Menu, Moon, Sun } from 'lucide-react';
import AdminSidebar from '../components/sidebar/AdminSidebar';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/themeStorage';
import { ICON_STROKE } from '../utils/rbacHelpers';

const AdminLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div
      className="min-h-[100dvh] flex flex-col lg:flex-row"
      style={{
        backgroundColor: 'var(--bg-base)',
        color: 'var(--text-primary)',
      }}
    >
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col lg:pl-[256px] min-w-0">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={sidebarOpen}
          className="lg:hidden fixed top-4 left-4 z-30 pressable btn-secondary inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl cursor-pointer"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <Menu
            className="w-5 h-5 shrink-0"
            strokeWidth={ICON_STROKE}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          title={
            theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          className="fixed top-4 right-4 z-30 pressable btn-secondary inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl cursor-pointer"
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          {theme === 'dark' ? (
            <Sun
              className="w-5 h-5 shrink-0"
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
            />
          ) : (
            <Moon
              className="w-5 h-5 shrink-0"
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
            />
          )}
        </button>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-6 lg:py-8">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
