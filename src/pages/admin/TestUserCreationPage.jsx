import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, RefreshCw, UserPlus, Users } from 'lucide-react';
import {
  useAuthUsersQuery,
  useRegisterAuthUserMutation,
} from '../../app/query/useAuthQueries';
import { CopyChip } from '../../components/ui/CopyChip';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { SkeletonTable } from '../../components/ui/SkeletonTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  ICON_STROKE,
  extractErrorMessage,
  shortUuid,
} from '../../utils/rbacHelpers';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TestUserCreationPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const usersQuery = useAuthUsersQuery({ skipErrorToast: false });
  const registerMutation = useRegisterAuthUserMutation();

  const users = Array.isArray(usersQuery.data) ? usersQuery.data : [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      full_name: '',
      email: '',
      password: '',
    },
    mode: 'onTouched',
  });

  const onSubmit = async (values) => {
    setSubmitError('');
    try {
      await registerMutation.mutateAsync({
        full_name: values.full_name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      reset();
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    }
  };

  const isSaving = isSubmitting || registerMutation.isPending;

  return (
    <div className="space-y-5">
      <PageHeader
        title="User Creation (Testing)"
        badge={<StatusBadge variant="warning">Temporary</StatusBadge>}
        action={
          <button
            type="button"
            disabled={usersQuery.isFetching}
            onClick={() => usersQuery.refetch()}
            className="pressable btn-secondary inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 shrink-0 ${usersQuery.isFetching ? 'animate-spin' : ''}`}
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Create User Form */}
        <section
          aria-labelledby="create-user-heading"
          className="lg:col-span-5 rounded-2xl border p-5 space-y-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-separator)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center gap-2">
            <UserPlus
              className="w-4 h-4 shrink-0"
              strokeWidth={ICON_STROKE}
              style={{ color: 'var(--text-secondary)' }}
              aria-hidden="true"
            />
            <h2
              id="create-user-heading"
              className="text-base font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Register Test User
            </h2>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="reg-full-name"
                className="block text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Full Name <span style={{ color: 'var(--text-tertiary)' }}>*</span>
              </label>
              <input
                id="reg-full-name"
                type="text"
                placeholder="Jane Doe"
                aria-invalid={Boolean(errors.full_name)}
                {...register('full_name', {
                  required: 'Full name is required',
                  validate: (v) =>
                    v.trim().length >= 1 || 'Full name cannot be empty',
                  maxLength: {
                    value: 100,
                    message: 'Maximum 100 characters',
                  },
                })}
                className="input-control w-full min-h-[44px] sm:h-10 px-3.5 rounded-xl text-[16px] sm:text-sm"
                style={{
                  borderColor: errors.full_name
                    ? 'var(--status-danger-border)'
                    : undefined,
                }}
              />
              {errors.full_name ? (
                <p
                  role="alert"
                  className="text-xs font-medium"
                  style={{ color: 'var(--status-danger)' }}
                >
                  {errors.full_name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-email"
                className="block text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Email <span style={{ color: 'var(--text-tertiary)' }}>*</span>
              </label>
              <input
                id="reg-email"
                type="email"
                placeholder="jane@company.com"
                aria-invalid={Boolean(errors.email)}
                {...register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: EMAIL_REGEX,
                    message: 'Enter a valid email address',
                  },
                })}
                className="input-control w-full min-h-[44px] sm:h-10 px-3.5 rounded-xl text-[16px] sm:text-sm"
                style={{
                  borderColor: errors.email
                    ? 'var(--status-danger-border)'
                    : undefined,
                }}
              />
              {errors.email ? (
                <p
                  role="alert"
                  className="text-xs font-medium"
                  style={{ color: 'var(--status-danger)' }}
                >
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-password"
                className="block text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Password <span style={{ color: 'var(--text-tertiary)' }}>*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min. 8 characters"
                  aria-invalid={Boolean(errors.password)}
                  {...register('password', {
                    required: 'Password is required',
                    minLength: {
                      value: 8,
                      message: 'Password must be at least 8 characters',
                    },
                    maxLength: {
                      value: 128,
                      message: 'Maximum 128 characters',
                    },
                  })}
                  className="input-control w-full min-h-[44px] sm:h-10 pl-3.5 pr-11 rounded-xl text-[16px] sm:text-sm"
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
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center w-9 h-9 rounded-lg cursor-pointer"
                  style={{ color: 'var(--text-tertiary)' }}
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
                  role="alert"
                  className="text-xs font-medium"
                  style={{ color: 'var(--status-danger)' }}
                >
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            {submitError ? (
              <div
                role="alert"
                className="rounded-xl border p-3 text-xs font-medium animate-view"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  borderColor: 'var(--status-danger-border)',
                  color: 'var(--status-danger)',
                }}
              >
                {submitError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSaving}
              className="pressable btn-primary w-full min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {isSaving ? 'Creating User…' : 'Create User'}
            </button>
          </form>
        </section>

        {/* Auth Users Directory */}
        <section
          aria-labelledby="auth-users-heading"
          className="lg:col-span-7 rounded-2xl border overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-separator)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div
            className="px-4 py-3 border-b flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-separator)',
            }}
          >
            <h2
              id="auth-users-heading"
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Registered Users ({users.length})
            </h2>
          </div>

          {usersQuery.isLoading ? (
            <div className="p-4">
              <SkeletonTable rows={4} />
            </div>
          ) : users.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={Users}
                title="No users found"
                description="Register a test user on the left to see it listed here."
              />
            </div>
          ) : (
            <div
              className="divide-y max-h-[460px] overflow-y-auto"
              style={{ borderColor: 'var(--border-separator)' }}
            >
              {users.map((u) => (
                <div
                  key={u.user_id}
                  className="table-row-hover px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p
                      className="text-sm font-semibold truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {u.username}
                    </p>
                    <p
                      className="text-xs truncate"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {u.email}
                    </p>
                  </div>
                  <CopyChip
                    value={u.user_id}
                    displayValue={shortUuid(u.user_id)}
                    label={`Copy UUID for ${u.username}`}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default TestUserCreationPage;
