import { useState } from 'react';
import { Navigate, useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Moon, Shield, Sun } from 'lucide-react';
import { useLoginMutation } from '../app/query/useAuthQueries';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useThemeStore } from '../store/themeStorage';
import { useAuthStore } from '../store/useAuthStore';
import { ICON_STROKE } from '../utils/rbacHelpers';
import { USER_PREVIEW_PROFILES } from '../utils/userPreviewData';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Login = () => {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const sessionMode = useAuthStore((state) => state.sessionMode);
  const setUserPreview = useAuthStore((state) => state.setUserPreview);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const loginMutation = useLoginMutation();

  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onTouched',
  });

  if (isAuthenticated) {
    return (
      <Navigate
        to={sessionMode === 'user_preview' ? '/user' : '/roles'}
        replace
      />
    );
  }

  const onSubmit = async (values) => {
    try {
      const response = await loginMutation.mutateAsync({
        email: values.email,
        password: values.password,
      });
      if (response?.access_token) {
        navigate({ to: '/roles' });
      }
    } catch {
      // Handled by axiosClient response interceptor
    }
  };

  const handleOpenUserPreview = (profileKey) => {
    setUserPreview(profileKey);
    navigate({ to: '/user' });
  };

  const isLoading = isSubmitting || loginMutation.isPending;

  return (
    <div
      className="min-h-[100dvh] flex flex-col"
      style={{
        backgroundColor: 'var(--bg-base)',
        color: 'var(--text-primary)',
      }}
    >
      <header
        className="h-16 px-4 sm:px-6 lg:px-8 border-b flex items-center justify-between safe-top"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
        }}
      >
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
          <span className="text-base font-semibold tracking-tight truncate">
            Precision Access
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          title={
            theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          className="pressable btn-subtle inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl cursor-pointer shrink-0"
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
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <section
          aria-labelledby="login-heading"
          className="animate-view w-full max-w-[440px] rounded-2xl border p-6 sm:p-8 space-y-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-separator)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="space-y-2">
            <StatusBadge variant="accent">Administrator Sign In</StatusBadge>
            <h1
              id="login-heading"
              className="text-2xl font-semibold leading-[1.25] tracking-tight pt-1"
            >
              Access Control Console
            </h1>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="login-email"
                className="block text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Email <span style={{ color: 'var(--text-tertiary)' }}>*</span>
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="admin@company.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
                {...register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: EMAIL_REGEX,
                    message: 'Enter a valid email address',
                  },
                })}
                className="input-control w-full min-h-[44px] sm:h-10 px-3 rounded-xl text-[16px] sm:text-sm"
                style={{
                  borderColor: errors.email
                    ? 'var(--status-danger-border)'
                    : undefined,
                }}
              />
              {errors.email ? (
                <p
                  id="login-email-error"
                  role="alert"
                  className="text-xs font-medium"
                  style={{ color: 'var(--status-danger)' }}
                >
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="login-password"
                className="block text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Password <span style={{ color: 'var(--text-tertiary)' }}>*</span>
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? 'login-password-error' : undefined
                  }
                  {...register('password', {
                    required: 'Password is required',
                    minLength: {
                      value: 1,
                      message: 'Password is required',
                    },
                    maxLength: {
                      value: 128,
                      message: 'Password must be 128 characters or fewer',
                    },
                  })}
                  className="input-control w-full min-h-[44px] sm:h-10 pl-3 pr-11 rounded-xl text-[16px] sm:text-sm"
                  style={{
                    borderColor: errors.password
                      ? 'var(--status-danger-border)'
                      : undefined,
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="btn-ghost absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff
                      className="w-4 h-4 shrink-0"
                      strokeWidth={ICON_STROKE}
                      aria-hidden="true"
                    />
                  ) : (
                    <Eye
                      className="w-4 h-4 shrink-0"
                      strokeWidth={ICON_STROKE}
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>
              {errors.password ? (
                <p
                  id="login-password-error"
                  role="alert"
                  className="text-xs font-medium"
                  style={{ color: 'var(--status-danger)' }}
                >
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="pressable btn-primary w-full min-h-[44px] sm:h-10 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Signing In…' : 'Sign In'}
            </button>
          </form>

          {/* Offline Testing Launcher for User-Oriented Panel (Zero Real API Requests) */}
          <div
            className="pt-4 border-t space-y-2.5"
            style={{ borderColor: 'var(--border-separator)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <p
                className="text-xs font-medium"
                style={{ color: 'var(--text-tertiary)' }}
              >
                User Panel UI Testing (Offline Preview)
              </p>
              <button
                type="button"
                onClick={() =>
                  setValue('email', 'admin@company.com', {
                    shouldDirty: true,
                  })
                }
                className="text-xs underline cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                Fill Admin Email
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {USER_PREVIEW_PROFILES.map((profile) => (
                <button
                  key={profile.key}
                  type="button"
                  title={`${profile.email} — ${profile.hint} (Offline UI Testing)`}
                  onClick={() => handleOpenUserPreview(profile.key)}
                  className="pressable btn-subtle h-9 px-3 rounded-lg text-xs font-medium cursor-pointer truncate"
                >
                  {profile.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Login;
