import { useId, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Moon,
  Sun,
  UserCheck,
} from 'lucide-react';
import {
  useLogoutMutation,
  useResetPasswordMutation,
} from '../../app/query/useAuthQueries';
import { CopyChip } from '../../components/ui/CopyChip';
import { PageHeader } from '../../components/ui/PageHeader';
import { ToggleSwitch } from '../../components/ui/ToggleSwitch';
import { useThemeStore } from '../../store/themeStorage';
import { useAuthStore } from '../../store/useAuthStore';
import {
  ICON_STROKE,
  extractErrorMessage,
  shortUuid,
} from '../../utils/rbacHelpers';

export const SettingsPage = () => {
  const navigate = useNavigate();
  const currentPassId = useId();
  const newPassId = useId();
  const confirmPassId = useId();

  const user = useAuthStore((state) => state.user);
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  const logoutMutation = useLogoutMutation();
  const resetPasswordMutation = useResetPasswordMutation();

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [serverError, setServerError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      current_password: '',
      new_password: '',
      confirm_password: '',
    },
    mode: 'onTouched',
  });

  const isDark = theme === 'dark';
  const isResetPending = isSubmitting || resetPasswordMutation.isPending;

  const onResetSubmit = async (values) => {
    setServerError('');
    setResetSuccess(false);
    try {
      await resetPasswordMutation.mutateAsync({
        current_password: values.current_password,
        new_password: values.new_password,
      });
      reset({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setResetSuccess(true);
    } catch (err) {
      setServerError(extractErrorMessage(err));
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // useLogoutMutation.onSettled clears local auth state regardless
    }
    navigate({ to: '/' });
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="Settings" />

      {/* Appearance Section */}
      <section
        aria-labelledby="appearance-heading"
        className="rounded-2xl border p-5 flex items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            {isDark ? (
              <Moon
                className="w-5 h-5 shrink-0"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
            ) : (
              <Sun
                className="w-5 h-5 shrink-0"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
            )}
          </div>
          <div className="min-w-0">
            <h2
              id="appearance-heading"
              className="text-base font-semibold truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              Appearance
            </h2>
            <p
              className="text-xs mt-0.5 truncate"
              style={{ color: 'var(--text-secondary)' }}
            >
              {isDark ? 'Dark Mode active' : 'Light Mode active'}
            </p>
          </div>
        </div>

        <ToggleSwitch
          checked={isDark}
          onChange={(checked) => setTheme(checked ? 'dark' : 'light')}
          ariaLabel={
            isDark ? 'Switch to light mode' : 'Switch to dark mode'
          }
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        />
      </section>

      {/* Password Reset Section */}
      <section
        aria-labelledby="password-reset-heading"
        className="rounded-2xl border p-5 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <KeyRound
            className="w-4 h-4 shrink-0"
            strokeWidth={ICON_STROKE}
            style={{ color: 'var(--text-secondary)' }}
            aria-hidden="true"
          />
          <h2
            id="password-reset-heading"
            className="text-base font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Password Reset
          </h2>
        </div>

        {resetSuccess ? (
          <div
            role="status"
            className="animate-view rounded-xl border p-3 flex items-center gap-2.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--status-success-bg)',
              borderColor: 'var(--status-success-border)',
              color: 'var(--status-success)',
            }}
          >
            <CheckCircle2
              className="w-4 h-4 shrink-0"
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
            />
            <span>Your password has been updated.</span>
          </div>
        ) : null}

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

        <form
          onSubmit={handleSubmit(onResetSubmit)}
          noValidate
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor={currentPassId}
              className="block text-xs font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Current Password{' '}
              <span style={{ color: 'var(--text-tertiary)' }}>*</span>
            </label>
            <div className="relative">
              <input
                id={currentPassId}
                type={showCurrent ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter current password"
                disabled={isResetPending}
                aria-invalid={Boolean(errors.current_password)}
                {...register('current_password', {
                  required: 'Current password is required.',
                  minLength: {
                    value: 1,
                    message: 'Current password is required.',
                  },
                  maxLength: {
                    value: 128,
                    message: 'Current password must be 128 characters or fewer.',
                  },
                })}
                className="input-control w-full min-h-[44px] sm:h-10 pl-3 pr-11 rounded-xl text-[16px] sm:text-sm"
                style={{
                  borderColor: errors.current_password
                    ? 'var(--status-danger-border)'
                    : undefined,
                }}
              />
              <button
                type="button"
                onClick={() => setShowCurrent((prev) => !prev)}
                aria-label={
                  showCurrent
                    ? 'Hide current password'
                    : 'Show current password'
                }
                className="btn-ghost absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
              >
                {showCurrent ? (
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
            {errors.current_password ? (
              <p
                role="alert"
                className="animate-view text-xs font-medium"
                style={{ color: 'var(--status-danger)' }}
              >
                {errors.current_password.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor={newPassId}
                className="block text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                New Password{' '}
                <span style={{ color: 'var(--text-tertiary)' }}>*</span>
              </label>
              <div className="relative">
                <input
                  id={newPassId}
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Min. 8 characters"
                  disabled={isResetPending}
                  aria-invalid={Boolean(errors.new_password)}
                  {...register('new_password', {
                    required: 'New password is required.',
                    minLength: {
                      value: 8,
                      message: 'New password must be at least 8 characters.',
                    },
                    maxLength: {
                      value: 128,
                      message: 'New password must be 128 characters or fewer.',
                    },
                    validate: (value, formValues) =>
                      value !== formValues.current_password ||
                      'New password must differ from current password.',
                  })}
                  className="input-control w-full min-h-[44px] sm:h-10 pl-3 pr-11 rounded-xl text-[16px] sm:text-sm"
                  style={{
                    borderColor: errors.new_password
                      ? 'var(--status-danger-border)'
                      : undefined,
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  aria-label={
                    showNew ? 'Hide new password' : 'Show new password'
                  }
                  className="btn-ghost absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                >
                  {showNew ? (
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
              {errors.new_password ? (
                <p
                  role="alert"
                  className="animate-view text-xs font-medium"
                  style={{ color: 'var(--status-danger)' }}
                >
                  {errors.new_password.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor={confirmPassId}
                className="block text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Confirm New Password{' '}
                <span style={{ color: 'var(--text-tertiary)' }}>*</span>
              </label>
              <div className="relative">
                <input
                  id={confirmPassId}
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Repeat new password"
                  disabled={isResetPending}
                  aria-invalid={Boolean(errors.confirm_password)}
                  {...register('confirm_password', {
                    required: 'Please confirm your new password.',
                    validate: (value, formValues) =>
                      value === formValues.new_password ||
                      'Passwords do not match.',
                  })}
                  className="input-control w-full min-h-[44px] sm:h-10 pl-3 pr-11 rounded-xl text-[16px] sm:text-sm"
                  style={{
                    borderColor: errors.confirm_password
                      ? 'var(--status-danger-border)'
                      : undefined,
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={
                    showConfirm
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  className="btn-ghost absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                >
                  {showConfirm ? (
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
              {errors.confirm_password ? (
                <p
                  role="alert"
                  className="animate-view text-xs font-medium"
                  style={{ color: 'var(--status-danger)' }}
                >
                  {errors.confirm_password.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isResetPending}
              className="pressable btn-primary w-full sm:w-auto min-h-[44px] sm:h-10 px-5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {isResetPending ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>

      {/* Account & Sign Out Section */}
      <section
        aria-labelledby="account-session-heading"
        className="rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            <UserCheck
              className="w-5 h-5 shrink-0"
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <h2
              id="account-session-heading"
              className="text-base font-semibold truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {user?.name || 'Administrator'}
            </h2>
            {user?.email ? (
              <p
                className="text-xs truncate"
                style={{ color: 'var(--text-secondary)' }}
              >
                {user.email}
              </p>
            ) : null}
            {user?.id ? (
              <div className="pt-0.5">
                <CopyChip
                  value={user.id}
                  displayValue={shortUuid(user.id)}
                  label="Copy current user UUID"
                />
              </div>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          disabled={logoutMutation.isPending}
          onClick={handleSignOut}
          className="pressable btn-danger inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer shrink-0 disabled:opacity-50"
        >
          <LogOut
            className="w-4 h-4 shrink-0"
            strokeWidth={ICON_STROKE}
            aria-hidden="true"
          />
          <span>{logoutMutation.isPending ? 'Signing Out…' : 'Sign Out'}</span>
        </button>
      </section>
    </div>
  );
};

export default SettingsPage;
