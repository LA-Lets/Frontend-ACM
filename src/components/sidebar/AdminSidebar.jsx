import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import {
  KeyRound,
  LogOut,
  Moon,
  Shield,
  Sun,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useThemeStore } from '../../store/themeStorage';
import { ICON_STROKE } from '../../utils/rbacHelpers';

const navItems = [
  { to: '/roles', label: 'Roles & Creation', icon: Shield },
  { to: '/access', label: 'Users & Access', icon: UserCheck },
  { to: '/permissions', label: 'Permissions Catalog', icon: KeyRound },
  { to: '/test-users', label: 'User Creation (Test)', icon: UserPlus },
];

const SidebarContent = ({
  pathname,
  theme,
  toggleTheme,
  onLogout,
  onLinkClick,
  showClose,
  onClose,
}) => (
  <div className="flex flex-col h-full">
    <div
      className="h-16 px-4 flex items-center justify-between gap-2 border-b shrink-0"
      style={{ borderColor: 'var(--border-separator)' }}
    >
      <Link
        to="/roles"
        onClick={onLinkClick}
        className="flex items-center gap-3 text-left min-w-0"
      >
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
          <p
            className="text-sm font-semibold leading-4 tracking-tight truncate"
            style={{ color: 'var(--text-primary)' }}
          >
            Access Control
          </p>
          <p
            className="text-xs mt-1 truncate"
            style={{ color: 'var(--text-tertiary)' }}
          >
            RBAC Console
          </p>
        </div>
      </Link>

      {showClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="pressable btn-subtle min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center cursor-pointer shrink-0"
        >
          <X
            className="w-5 h-5 shrink-0"
            strokeWidth={ICON_STROKE}
            aria-hidden="true"
          />
        </button>
      ) : null}
    </div>

    <nav
      aria-label="Workspace Navigation"
      className="flex-1 p-3 space-y-1 overflow-y-auto"
    >
      <p
        className="px-3 pt-2 pb-2 text-xs font-medium"
        style={{ color: 'var(--text-tertiary)' }}
      >
        Workspace
      </p>
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.to || pathname.startsWith(`${item.to}/`);

        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onLinkClick}
            aria-current={isActive ? 'page' : undefined}
            className={`pressable w-full flex items-center gap-3 px-3 min-h-[44px] sm:h-10 rounded-xl text-sm font-medium ${
              isActive ? '' : 'btn-ghost'
            }`}
            style={
              isActive
                ? {
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-separator)',
                  }
                : undefined
            }
          >
            <Icon
              className="w-5 h-5 shrink-0"
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
            />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>

    <div
      className="p-3 space-y-2 border-t shrink-0"
      style={{ borderColor: 'var(--border-separator)' }}
    >
      <button
        type="button"
        onClick={toggleTheme}
        className="pressable btn-subtle w-full flex items-center gap-3 px-3 min-h-[44px] sm:h-10 rounded-xl text-sm font-medium cursor-pointer"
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
        <span className="truncate">
          {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </span>
      </button>

      <button
        type="button"
        onClick={onLogout}
        className="pressable btn-danger w-full flex items-center gap-3 px-3 min-h-[44px] sm:h-10 rounded-xl text-sm font-medium cursor-pointer"
      >
        <LogOut
          className="w-5 h-5 shrink-0"
          strokeWidth={ICON_STROKE}
          aria-hidden="true"
        />
        <span className="truncate">Sign Out</span>
      </button>
    </div>
  </div>
);

const AdminSidebar = ({ isOpen = false, onClose = () => {} }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleLogout = () => {
    logout();
    onClose();
    navigate({ to: '/' });
  };

  return (
    <>
      <aside
        aria-label="Desktop navigation"
        className="hidden lg:flex lg:flex-col lg:w-[256px] lg:fixed lg:inset-y-0 lg:left-0 border-r z-30"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
        }}
      >
        <SidebarContent
          pathname={pathname}
          theme={theme}
          toggleTheme={toggleTheme}
          onLogout={handleLogout}
          onLinkClick={undefined}
          showClose={false}
          onClose={onClose}
        />
      </aside>

      <div
        data-open={isOpen ? 'true' : 'false'}
        aria-hidden={!isOpen}
        inert={!isOpen}
        className="drawer-root lg:hidden fixed inset-0 z-50"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        <div
          onClick={onClose}
          aria-hidden="true"
          className="modal-backdrop fixed inset-0 bg-black/60 backdrop-blur-[4px]"
        />
        <aside
          className="drawer-panel relative z-10 w-[280px] max-w-[85vw] h-full border-r"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-separator)',
          }}
        >
          <SidebarContent
            pathname={pathname}
            theme={theme}
            toggleTheme={toggleTheme}
            onLogout={handleLogout}
            onLinkClick={onClose}
            showClose
            onClose={onClose}
          />
        </aside>
      </div>
    </>
  );
};

export default AdminSidebar;
