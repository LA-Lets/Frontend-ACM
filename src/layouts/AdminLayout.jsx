import { useState } from 'react';
import { Navigate, Outlet } from '@tanstack/react-router';
import { Menu, Moon, Sun, User } from 'lucide-react';
import Breadcrumbs from '../components/Breadcrumbs';
import AdminSidebar from '../components/sidebar/AdminSidebar';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/themeStorage';
import { ICON_STROKE, shortUuid } from '../utils/rbacHelpers';

const AdminLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const sessionMode = useAuthStore((state) => state.sessionMode);
  const user = useAuthStore((state) => state.user);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (sessionMode === 'user_preview') {
    return <Navigate to="/user" replace />;
  }

  const displayLabel = user?.email || user?.name || 'Authenticated Session';
  const truncatedUserId = shortUuid(user?.id);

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
        <header
          className="sticky top-0 z-20 glass-chrome safe-top border-b"
          style={{ borderColor: 'var(--border-separator)' }}
        >
          <div className="h-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={sidebarOpen}
                className="lg:hidden pressable btn-secondary inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-1 rounded-xl cursor-pointer shrink-0"
              >
                <Menu
                  className="w-5 h-5 shrink-0"
                  strokeWidth={ICON_STROKE}
                  aria-hidden="true"
                />
              </button>

              <Breadcrumbs />
            </div>

            <div className="flex items-center gap-3 shrink-0 min-w-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === 'dark'
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
                }
                title={
                  theme === 'dark'
                    ? 'Switch to light mode'
                    : 'Switch to dark mode'
                }
                className="pressable btn-secondary inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl cursor-pointer shrink-0"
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

              <div
                className="flex items-center gap-2 h-10 px-3 rounded-xl border min-w-0 max-w-[180px] sm:max-w-[240px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-separator)',
                }}
                title={
                  user?.id
                    ? `${displayLabel} (${user.id})`
                    : `${displayLabel} — Token Session`
                }
              >
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <User
                    className="w-4 h-4 shrink-0"
                    strokeWidth={ICON_STROKE}
                    aria-hidden="true"
                  />
                </div>
                <div className="leading-tight min-w-0">
                  <p
                    className="text-xs font-semibold truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {displayLabel}
                  </p>
                  <p
                    className="text-xs font-mono-code truncate"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    {truncatedUserId || 'Token Session'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
