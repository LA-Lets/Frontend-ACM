import { useState } from 'react';
import { Navigate, useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { useLoginMutation } from '../app/query/useAuthQueries';
import { useThemeStore } from '../store/themeStorage';
import { useAuthStore } from '../store/useAuthStore';
import { ICON_STROKE, extractErrorMessage } from '../utils/rbacHelpers';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Login = () => {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const loginMutation = useLoginMutation();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onTouched',
  });

  if (isAuthenticated) {
    return <Navigate to="/roles" replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const response = await loginMutation.mutateAsync({
        email: values.email,
        password: values.password,
      });
      if (response?.access_token) {
        navigate({ to: '/roles' });
      }
    } catch (err) {
      setServerError(extractErrorMessage(err) || 'Invalid email or password.');
    }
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
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={
          theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
        }
        title={
          theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
        }
        className="fixed top-4 right-4 z-30 pressable btn-subtle inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl cursor-pointer"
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
          <div className="text-center space-y-1.5">
            <h1
              id="login-heading"
              className="text-3xl font-black tracking-tight select-none"
            >
              <span className="italic text-emerald-500">LETS</span>
              <span style={{ color: 'var(--text-primary)' }}>ACM</span>
            </h1>
            <p
              className="text-sm"
              style={{ color: 'var(--text-secondary)' }}
            >
              Welcome back! Please log in to your account.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {serverError ? (
              <div
                role="alert"
                className="animate-view rounded-xl border p-3 text-xs sm:text-sm font-medium"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  borderColor: 'var(--status-danger-border)',
                  color: 'var(--status-danger)',
                }}
              >
                {serverError}
              </div>
            ) : null}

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
        </section>
      </main>
    </div>
  );
};

export default Login;
