import { Navigate, Outlet, useNavigate } from '@tanstack/react-router';
import { LogOut, Moon, Shield, Sun, User } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/themeStorage';
import { ICON_STROKE, shortUuid } from '../utils/rbacHelpers';

const UserPanelLayout = ({ children }) => {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const previewProfile = useAuthStore((state) => state.previewProfile);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const subtitleLabel =
    previewProfile === 'basic' ? 'Account Session' : 'Permissions View';
  const displayLabel =
    user?.name || user?.email || 'Authenticated Session';

  const handleSignOut = () => {
    logout();
    navigate({ to: '/' });
  };

  return (
    <div
      className="min-h-[100dvh] flex flex-col"
      style={{
        backgroundColor: 'var(--bg-base)',
        color: 'var(--text-primary)',
      }}
    >
      <header
        className="sticky top-0 z-20 glass-chrome safe-top border-b"
        style={{ borderColor: 'var(--border-separator)' }}
      >
        <div className="h-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
              }}
            >
              <Shield
                className="w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-4 tracking-tight truncate">
                Access Control
              </p>
              <p
                className="text-xs mt-1 truncate"
                style={{ color: 'var(--text-tertiary)' }}
              >
                {subtitleLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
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
              className="hidden sm:flex items-center gap-2 h-10 px-3 rounded-xl border min-w-0 max-w-[240px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-separator)',
              }}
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
                  title={displayLabel}
                  style={{ color: 'var(--text-primary)' }}
                >
                  {displayLabel}
                </p>
                <p
                  className="text-xs font-mono-code truncate"
                  title={user?.id || 'Token Session'}
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  {user?.id ? shortUuid(user.id) : 'Token Session'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="pressable btn-secondary inline-flex items-center justify-center gap-2 min-h-[44px] sm:h-10 px-3 sm:px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
            >
              <LogOut
                className="w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {children || <Outlet />}
      </main>
    </div>
  );
};

export default UserPanelLayout;
