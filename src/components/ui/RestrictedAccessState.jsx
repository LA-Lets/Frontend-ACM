import { useNavigate } from '@tanstack/react-router';
import { AlertTriangle, KeyRound, LogOut, RefreshCw, ShieldBan } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { ICON_STROKE } from '../../utils/rbacHelpers';
import { StatusBadge } from './StatusBadge';

export const RestrictedAccessState = ({
  status = 403,
  title,
  message,
  requiredPermission,
  onRetry,
}) => {
  const navigate = useNavigate();
  const isForbidden = status === 403;
  const Icon = isForbidden ? ShieldBan : AlertTriangle;

  const resolvedTitle =
    title ||
    (isForbidden
      ? 'Access Restricted (403 Forbidden)'
      : 'Unable to Load Access Data');

  const resolvedMessage =
    message ||
    (isForbidden
      ? 'Your current Bearer token does not hold the required administrative permission to view or modify this section.'
      : 'An error occurred while communicating with the Access Control service.');

  const handleSignOut = () => {
    useAuthStore.getState().logout();
    navigate({ to: '/' });
  };

  return (
    <section
      aria-live="polite"
      className="mx-auto my-6 max-w-xl rounded-2xl border p-6"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-separator)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div className="flex flex-col items-start gap-4 sm:flex-row">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
          style={{
            backgroundColor: isForbidden
              ? 'var(--status-danger-bg)'
              : 'var(--status-warning-bg)',
            borderColor: isForbidden
              ? 'var(--status-danger-border)'
              : 'var(--status-warning-border)',
            color: isForbidden
              ? 'var(--status-danger)'
              : 'var(--status-warning)',
          }}
        >
          <Icon className="h-6 w-6" strokeWidth={ICON_STROKE} aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <h2
              className="text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {resolvedTitle}
            </h2>
            <p
              className="mt-1 text-sm leading-normal"
              style={{ color: 'var(--text-secondary)' }}
            >
              {resolvedMessage}
            </p>
          </div>

          {requiredPermission ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                className="text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Required permission:
              </span>
              <StatusBadge
                variant="danger"
                icon={KeyRound}
                className="font-mono-code"
              >
                {requiredPermission}
              </StatusBadge>
            </div>
          ) : null}

          <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:flex-wrap">
            {typeof onRetry === 'function' ? (
              <button
                type="button"
                onClick={onRetry}
                className="pressable btn-primary inline-flex min-h-[44px] sm:h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold cursor-pointer"
              >
                <RefreshCw
                  className="h-4 w-4 shrink-0"
                  strokeWidth={ICON_STROKE}
                  aria-hidden="true"
                />
                <span>Retry Request</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleSignOut}
              className="pressable btn-secondary inline-flex min-h-[44px] sm:h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium cursor-pointer"
            >
              <LogOut
                className="h-4 w-4 shrink-0"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
              <span>Switch Token / Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RestrictedAccessState;
