import { useState } from 'react';
import { AlertTriangle, ChevronDown, ListChecks } from 'lucide-react';
import {
  ICON_STROKE,
  formatOptionalText,
  shortUuid,
} from '../../utils/rbacHelpers';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { StatusBadge } from '../ui/StatusBadge';

const DIFF_SLICE_STEP = 25;

export const DiffReviewSheet = ({
  open,
  onClose,
  roleName,
  addedPermissions = [],
  removedPermissions = [],
  serviceById = {},
  isOwnActiveRole = false,
  onDiscardAll,
  onConfirmSave,
  isSaving = false,
}) => {
  const [ackSelfRoleChange, setAckSelfRoleChange] = useState(false);
  const [grantsOpen, setGrantsOpen] = useState(true);
  const [revokesOpen, setRevokesOpen] = useState(true);
  const [grantLimit, setGrantLimit] = useState(DIFF_SLICE_STEP);
  const [revokeLimit, setRevokeLimit] = useState(DIFF_SLICE_STEP);

  const totalChanges = addedPermissions.length + removedPermissions.length;
  const confirmDisabled =
    totalChanges === 0 || isSaving || (isOwnActiveRole && !ackSelfRoleChange);

  const visibleGrants = addedPermissions.slice(0, grantLimit);
  const visibleRevokes = removedPermissions.slice(0, revokeLimit);

  const handleClose = () => {
    setAckSelfRoleChange(false);
    onClose?.();
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={handleClose}
      title={`Review Changes — ${roleName} (${totalChanges})`}
      icon={ListChecks}
      iconVariant="accent"
      maxWidth="600px"
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            disabled={isSaving || totalChanges === 0}
            onClick={() => {
              onDiscardAll?.();
              handleClose();
            }}
            className="pressable btn-danger min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer disabled:opacity-40"
          >
            Discard All
          </button>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={handleClose}
              className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer disabled:opacity-50"
            >
              Keep Editing
            </button>
            <button
              type="button"
              disabled={confirmDisabled}
              onClick={() => onConfirmSave?.()}
              className="pressable btn-primary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSaving ? 'Saving…' : `Confirm & Save (${totalChanges})`}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {totalChanges > 0 ? (
          <div className="flex items-center gap-2 flex-wrap">
            {addedPermissions.length > 0 ? (
              <StatusBadge variant="success">
                +{addedPermissions.length} Grant
              </StatusBadge>
            ) : null}
            {removedPermissions.length > 0 ? (
              <StatusBadge variant="danger">
                -{removedPermissions.length} Revoke
              </StatusBadge>
            ) : null}
          </div>
        ) : null}

        {isOwnActiveRole ? (
          <div
            className="p-4 rounded-xl border space-y-3 text-sm leading-normal transition-colors duration-150"
            style={{
              backgroundColor: 'var(--status-warning-bg)',
              borderColor: ackSelfRoleChange
                ? 'var(--border-strong)'
                : 'var(--status-warning-border)',
              color: 'var(--status-warning)',
            }}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="w-4 h-4 shrink-0 mt-0.5"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p
                  className="font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  You are modifying your own active role
                </p>
                <p
                  className="mt-1 text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Removing access control permissions from your assigned role may
                  immediately restrict your access to this console.
                </p>
              </div>
            </div>
            <label
              className="flex items-center gap-3 cursor-pointer pt-1"
              style={{ color: 'var(--text-primary)' }}
            >
              <input
                type="checkbox"
                checked={ackSelfRoleChange}
                onChange={(e) => setAckSelfRoleChange(e.target.checked)}
                className="w-4 h-4 accent-current shrink-0"
              />
              <span className="text-xs font-medium">
                I understand these changes apply to my current active role
              </span>
            </label>
          </div>
        ) : null}

        {addedPermissions.length > 0 ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setGrantsOpen((prev) => !prev)}
              aria-expanded={grantsOpen}
              className="w-full flex items-center justify-between gap-2 py-1 cursor-pointer text-left"
            >
              <h4
                className="text-xs font-semibold uppercase tracking-wider tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                Permissions to Grant ({addedPermissions.length})
              </h4>
              <ChevronDown
                data-open={grantsOpen ? 'true' : 'false'}
                className="accordion-chevron w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                style={{ color: 'var(--text-tertiary)' }}
                aria-hidden="true"
              />
            </button>
            <div
              className="accordion-content"
              data-open={grantsOpen ? 'true' : 'false'}
            >
              <div className="accordion-inner">
                <div
                  className="rounded-xl border divide-y overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-separator)',
                  }}
                >
                  {visibleGrants.map((p) => {
                    const svc = serviceById[p.service_id];
                    return (
                      <div
                        key={p.id}
                        className="p-3.5 sm:p-4 flex items-start justify-between gap-3 row-contain"
                      >
                        <div className="min-w-0">
                          <span className="text-sm font-semibold font-mono-code wrap-anywhere">
                            {p.name}
                          </span>
                          <p
                            className="text-xs mt-1"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {formatOptionalText(p.description)}
                          </p>
                          <p
                            className="text-xs mt-1"
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            {svc?.name || shortUuid(p.service_id)}
                          </p>
                        </div>
                        <StatusBadge variant="success">+ Grant</StatusBadge>
                      </div>
                    );
                  })}

                  {addedPermissions.length > visibleGrants.length ? (
                    <button
                      type="button"
                      onClick={() =>
                        setGrantLimit((prev) => prev + DIFF_SLICE_STEP)
                      }
                      className="w-full py-2.5 text-xs font-semibold cursor-pointer hover:underline tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      Show more ({addedPermissions.length - visibleGrants.length}{' '}
                      remaining)
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {removedPermissions.length > 0 ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setRevokesOpen((prev) => !prev)}
              aria-expanded={revokesOpen}
              className="w-full flex items-center justify-between gap-2 py-1 cursor-pointer text-left"
            >
              <h4
                className="text-xs font-semibold uppercase tracking-wider tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                Permissions to Revoke ({removedPermissions.length})
              </h4>
              <ChevronDown
                data-open={revokesOpen ? 'true' : 'false'}
                className="accordion-chevron w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                style={{ color: 'var(--text-tertiary)' }}
                aria-hidden="true"
              />
            </button>
            <div
              className="accordion-content"
              data-open={revokesOpen ? 'true' : 'false'}
            >
              <div className="accordion-inner">
                <div
                  className="rounded-xl border divide-y overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-separator)',
                  }}
                >
                  {visibleRevokes.map((p) => {
                    const svc = serviceById[p.service_id];
                    return (
                      <div
                        key={p.id}
                        className="p-3.5 sm:p-4 flex items-start justify-between gap-3 row-contain"
                      >
                        <div className="min-w-0">
                          <span className="text-sm font-semibold font-mono-code wrap-anywhere">
                            {p.name}
                          </span>
                          <p
                            className="text-xs mt-1"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {formatOptionalText(p.description)}
                          </p>
                          <p
                            className="text-xs mt-1"
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            {svc?.name || shortUuid(p.service_id)}
                          </p>
                        </div>
                        <StatusBadge variant="danger">- Revoke</StatusBadge>
                      </div>
                    );
                  })}

                  {removedPermissions.length > visibleRevokes.length ? (
                    <button
                      type="button"
                      onClick={() =>
                        setRevokeLimit((prev) => prev + DIFF_SLICE_STEP)
                      }
                      className="w-full py-2.5 text-xs font-semibold cursor-pointer hover:underline tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      Show more (
                      {removedPermissions.length - visibleRevokes.length}{' '}
                      remaining)
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </ResponsiveModal>
  );
};

export default DiffReviewSheet;
