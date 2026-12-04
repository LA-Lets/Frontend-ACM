import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  useAuthUsersQuery,
  useRegisterAuthUserMutation,
  useResendAuthOtpMutation,
  useVerifyAuthEmailMutation,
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
  const [pendingEmail, setPendingEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');

  const usersQuery = useAuthUsersQuery({ skipErrorToast: false });
  const registerMutation = useRegisterAuthUserMutation();
  const verifyMutation = useVerifyAuthEmailMutation();
  const resendMutation = useResendAuthOtpMutation();

  const users = Array.isArray(usersQuery.data) ? usersQuery.data : [];

  const {
    register: registerUser,
    handleSubmit: handleRegisterSubmit,
    reset: resetRegisterForm,
    formState: { errors: regErrors, isSubmitting: regSubmitting },
  } = useForm({
    defaultValues: {
      full_name: '',
      email: '',
      password: '',
    },
    mode: 'onTouched',
  });

  const {
    register: registerVerify,
    handleSubmit: handleVerifySubmit,
    reset: resetVerifyForm,
    formState: { errors: verifyErrors, isSubmitting: verifySubmitting },
  } = useForm({
    defaultValues: {
      otp: '',
    },
    mode: 'onTouched',
  });

  const onRegisterSubmit = async (values) => {
    setSubmitError('');
    setVerifiedEmail('');
    try {
      const normalizedEmail = values.email.trim();
      await registerMutation.mutateAsync({
        full_name: values.full_name.trim(),
        email: normalizedEmail,
        password: values.password,
      });
      resetRegisterForm();
      resetVerifyForm({ otp: '' });
      setPendingEmail(normalizedEmail);
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    }
  };

  const onVerifySubmit = async (values) => {
    if (!pendingEmail) return;
    setSubmitError('');
    try {
      await verifyMutation.mutateAsync({
        email: pendingEmail,
        otp: values.otp.trim(),
      });
      setVerifiedEmail(pendingEmail);
      setPendingEmail('');
      resetVerifyForm({ otp: '' });
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    }
  };

  const handleResendOtp = async () => {
    if (!pendingEmail) return;
    setSubmitError('');
    try {
      await resendMutation.mutateAsync({ email: pendingEmail });
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    }
  };

  const isRegistering = regSubmitting || registerMutation.isPending;
  const isVerifying = verifySubmitting || verifyMutation.isPending;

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
        {/* Register User -> Inline OTP Verification */}
        <section
          aria-labelledby="create-user-heading"
          className="lg:col-span-5 rounded-2xl border p-5 space-y-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-separator)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {pendingEmail ? (
                <KeyRound
                  className="w-4 h-4 shrink-0"
                  strokeWidth={ICON_STROKE}
                  style={{ color: 'var(--text-secondary)' }}
                  aria-hidden="true"
                />
              ) : (
                <UserPlus
                  className="w-4 h-4 shrink-0"
                  strokeWidth={ICON_STROKE}
                  style={{ color: 'var(--text-secondary)' }}
                  aria-hidden="true"
                />
              )}
              <h2
                id="create-user-heading"
                className="text-base font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {pendingEmail ? 'Verify Email OTP' : 'Register Test User'}
              </h2>
            </div>

            {pendingEmail ? (
              <button
                type="button"
                onClick={() => {
                  setSubmitError('');
                  setPendingEmail('');
                  resetVerifyForm({ otp: '' });
                }}
                className="text-xs font-medium underline cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                New User
              </button>
            ) : null}
          </div>

          {verifiedEmail ? (
            <div
              role="status"
              className="rounded-xl border p-3.5 flex items-start gap-2.5 text-xs animate-view"
              style={{
                backgroundColor: 'var(--status-success-bg)',
                borderColor: 'var(--status-success-border)',
                color: 'var(--status-success)',
              }}
            >
              <CheckCircle2
                className="w-4 h-4 shrink-0 mt-0.5"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
              <p className="font-semibold">
                {verifiedEmail} verified and ready.
              </p>
            </div>
          ) : null}

          {!pendingEmail ? (
            <form
              key="register-form"
              onSubmit={handleRegisterSubmit(onRegisterSubmit)}
              noValidate
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="reg-full-name"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Full Name{' '}
                  <span style={{ color: 'var(--text-tertiary)' }}>*</span>
                </label>
                <input
                  id="reg-full-name"
                  type="text"
                  placeholder="Jane Doe"
                  aria-invalid={Boolean(regErrors.full_name)}
                  {...registerUser('full_name', {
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
                    borderColor: regErrors.full_name
                      ? 'var(--status-danger-border)'
                      : undefined,
                  }}
                />
                {regErrors.full_name ? (
                  <p
                    role="alert"
                    className="text-xs font-medium"
                    style={{ color: 'var(--status-danger)' }}
                  >
                    {regErrors.full_name.message}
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
                  aria-invalid={Boolean(regErrors.email)}
                  {...registerUser('email', {
                    required: 'Email is required',
                    pattern: {
                      value: EMAIL_REGEX,
                      message: 'Enter a valid email address',
                    },
                  })}
                  className="input-control w-full min-h-[44px] sm:h-10 px-3.5 rounded-xl text-[16px] sm:text-sm"
                  style={{
                    borderColor: regErrors.email
                      ? 'var(--status-danger-border)'
                      : undefined,
                  }}
                />
                {regErrors.email ? (
                  <p
                    role="alert"
                    className="text-xs font-medium"
                    style={{ color: 'var(--status-danger)' }}
                  >
                    {regErrors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Password{' '}
                  <span style={{ color: 'var(--text-tertiary)' }}>*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min. 8 characters"
                    aria-invalid={Boolean(regErrors.password)}
                    {...registerUser('password', {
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
                      borderColor: regErrors.password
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
                {regErrors.password ? (
                  <p
                    role="alert"
                    className="text-xs font-medium"
                    style={{ color: 'var(--status-danger)' }}
                  >
                    {regErrors.password.message}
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
                disabled={isRegistering}
                className="pressable btn-primary w-full min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {isRegistering ? 'Registering…' : 'Register & Send OTP'}
              </button>
            </form>
          ) : (
            <form
              key="verify-form"
              onSubmit={handleVerifySubmit(onVerifySubmit)}
              noValidate
              className="space-y-4 animate-view"
            >
              <div
                className="rounded-xl border px-3.5 py-2.5 text-xs"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-separator)',
                  color: 'var(--text-secondary)',
                }}
              >
                OTP sent to{' '}
                <strong
                  className="font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {pendingEmail}
                </strong>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="verify-otp"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Paste 6-Digit OTP{' '}
                    <span style={{ color: 'var(--text-tertiary)' }}>*</span>
                  </label>
                  <button
                    type="button"
                    disabled={resendMutation.isPending}
                    onClick={handleResendOtp}
                    className="text-xs font-medium underline cursor-pointer disabled:opacity-50"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {resendMutation.isPending ? 'Resending…' : 'Resend OTP'}
                  </button>
                </div>
                <input
                  id="verify-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  aria-invalid={Boolean(verifyErrors.otp)}
                  {...registerVerify('otp', {
                    required: '6-digit OTP is required',
                    validate: (v) =>
                      v.trim().length === 6 || 'OTP must be exactly 6 characters',
                  })}
                  className="input-control w-full min-h-[44px] sm:h-10 px-3.5 rounded-xl text-[16px] sm:text-sm font-mono-code tracking-widest"
                  style={{
                    borderColor: verifyErrors.otp
                      ? 'var(--status-danger-border)'
                      : undefined,
                  }}
                />
                {verifyErrors.otp ? (
                  <p
                    role="alert"
                    className="text-xs font-medium"
                    style={{ color: 'var(--status-danger)' }}
                  >
                    {verifyErrors.otp.message}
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
                disabled={isVerifying}
                className="pressable btn-primary w-full min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {isVerifying ? 'Verifying…' : 'Verify OTP'}
              </button>
            </form>
          )}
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
                description="Register and verify a test user on the left to see it listed here."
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
