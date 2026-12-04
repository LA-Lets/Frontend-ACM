import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';
import { ArrowUpRight, Check, Copy, KeyRound, Search } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  usePermissionQuery,
  usePermissionRolesQuery,
} from '../../app/query/usePermissionsQueries';
import {
  ACM_PERMISSIONS,
  ICON_STROKE,
  copyToClipboard,
  formatOptionalText,
  shortUuid,
} from '../../utils/rbacHelpers';
import { CopyChip } from '../ui/CopyChip';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { StatusBadge } from '../ui/StatusBadge';

const ROLES_SLICE_STEP = 25;

const PermissionInspectorBody = ({
  resolvedPermission,
  service,
  grantingRoles,
  rolesLoading,
  isRolesRestricted,
  copiedKey,
  onCopyKey,
  onJumpToRole,
}) => {
  const [roleLimit, setRoleLimit] = useState(ROLES_SLICE_STEP);
  const [copiedJson, setCopiedJson] = useState(false);

  useEffect(() => {
    if (!copiedJson) return undefined;
    const timer = window.setTimeout(() => setCopiedJson(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copiedJson]);

  const handleCopyJson = async () => {
    const json = JSON.stringify(resolvedPermission.metadata_json, null, 2);
    const ok = await copyToClipboard(json);
    if (ok) {
      setCopiedJson(true);
      toast.success('Copied metadata JSON');
    } else {
      toast.error('Clipboard access failed. Please copy manually.');
    }
  };

  const { register, control } = useForm({
    defaultValues: { roleQuery: '' },
    mode: 'onTouched',
  });

  const roleQuery = (useWatch({ control, name: 'roleQuery' }) ?? '')
    .trim()
    .toLowerCase();

  const filteredRoles = !roleQuery
    ? grantingRoles
    : grantingRoles.filter(
        (r) =>
          r.name?.toLowerCase().includes(roleQuery) ||
          r.description?.toLowerCase().includes(roleQuery) ||
          r.id?.toLowerCase().includes(roleQuery),
      );

  const visibleRoles = filteredRoles.slice(0, roleLimit);
  const hasMoreRoles = filteredRoles.length > visibleRoles.length;

  const hasMetadataJson =
    resolvedPermission.metadata_json !== null &&
    resolvedPermission.metadata_json !== undefined;

  return (
    <div className="space-y-6">
      {/* Identity Card */}
      <div
        className="rounded-xl p-4 space-y-3"
        style={{ backgroundColor: 'var(--bg-elevated)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className="text-xs font-medium"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Canonical Permission Key
            </p>
            <p
              className="text-base font-semibold font-mono-code wrap-anywhere mt-1"
              style={{ color: 'var(--text-primary)' }}
            >
              {resolvedPermission.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onCopyKey}
            className="pressable btn-secondary inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
          >
            {copiedKey ? (
              <Check
                className="w-4 h-4 shrink-0 animate-pop"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
            ) : (
              <Copy
                className="w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
            )}
            <span>{copiedKey ? 'Copied' : 'Copy Key'}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <StatusBadge
            variant={
              resolvedPermission.is_active !== false ? 'success' : 'danger'
            }
            dot
          >
            {resolvedPermission.is_active !== false ? 'Active' : 'Inactive'}
          </StatusBadge>
          {service && service.is_active === false ? (
            <StatusBadge variant="warning" dot>
              Service Inactive
            </StatusBadge>
          ) : null}
        </div>

        <div
          className="pt-3 border-t space-y-3 text-sm"
          style={{ borderColor: 'var(--border-separator)' }}
        >
          <div>
            <p
              className="text-xs font-medium"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Description
            </p>
            <p
              className="mt-1 leading-normal"
              style={{ color: 'var(--text-primary)' }}
            >
              {formatOptionalText(resolvedPermission.description)}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="min-w-0">
              <p
                className="text-xs font-medium"
                style={{ color: 'var(--text-tertiary)' }}
              >
                Permission UUID
              </p>
              <div className="mt-1">
                <CopyChip
                  value={resolvedPermission.id}
                  displayValue={shortUuid(resolvedPermission.id)}
                  label="Copy permission UUID"
                />
              </div>
            </div>
            <div className="min-w-0">
              <p
                className="text-xs font-medium"
                style={{ color: 'var(--text-tertiary)' }}
              >
                Owning Service
              </p>
              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                <span
                  className="font-semibold truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {service?.name || shortUuid(resolvedPermission.service_id)}
                </span>
                {service?.identifier ? (
                  <span
                    className="text-xs font-mono-code"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    ({service.identifier})
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Optional Metadata JSON */}
      {hasMetadataJson ? (
        <div
          className="rounded-xl border overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-separator)',
          }}
        >
          <div
            className="px-4 py-2.5 border-b flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
            }}
          >
            <h4
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Metadata JSON
            </h4>
            <button
              type="button"
              onClick={handleCopyJson}
              className="pressable btn-subtle inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-medium cursor-pointer shrink-0"
            >
              {copiedJson ? (
                <Check
                  className="w-3.5 h-3.5 shrink-0 animate-pop"
                  strokeWidth={ICON_STROKE}
                  aria-hidden="true"
                />
              ) : (
                <Copy
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={ICON_STROKE}
                  aria-hidden="true"
                />
              )}
              <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
            </button>
          </div>
          <pre
            className="p-4 text-xs font-mono-code overflow-x-auto"
            style={{ color: 'var(--text-primary)' }}
          >
            {JSON.stringify(resolvedPermission.metadata_json, null, 2)}
          </pre>
        </div>
      ) : null}

      {/* Granting Roles */}
      <div className="space-y-2">
        <h4
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: 'var(--text-secondary)' }}
        >
          Granting Roles (
          {isRolesRestricted
            ? 'Restricted'
            : rolesLoading
              ? '…'
              : grantingRoles.length}
          )
        </h4>

        {!isRolesRestricted && !rolesLoading && grantingRoles.length > 12 ? (
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={ICON_STROKE}
              style={{ color: 'var(--text-tertiary)' }}
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Filter granting roles..."
              {...register('roleQuery', {
                onChange: () => setRoleLimit(ROLES_SLICE_STEP),
              })}
              className="input-control w-full h-9 pl-8 pr-3 rounded-xl text-[16px] sm:text-xs"
            />
          </div>
        ) : null}

        {isRolesRestricted ? (
          <div
            className="p-4 rounded-xl border text-sm"
            style={{
              backgroundColor: 'var(--status-warning-bg)',
              borderColor: 'var(--status-warning-border)',
              color: 'var(--text-secondary)',
            }}
          >
            Granting roles require{' '}
            <code
              className="font-mono-code text-xs"
              style={{ color: 'var(--text-primary)' }}
            >
              {ACM_PERMISSIONS.PERMISSION_ROLES_LIST}
            </code>
            .
          </div>
        ) : rolesLoading ? (
          <p
            className="text-sm p-4 rounded-xl"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            Loading granting roles…
          </p>
        ) : filteredRoles.length === 0 ? (
          <p
            className="text-sm p-4 rounded-xl"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            {grantingRoles.length === 0
              ? 'No roles currently grant this permission.'
              : 'No granting roles match your filter.'}
          </p>
        ) : (
          <div
            className="rounded-xl border divide-y overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-separator)',
            }}
          >
            {visibleRoles.map((role) => {
              const isActiveRole =
                role.is_active !== false && role.deleted_at === null;
              return (
                <div
                  key={role.id}
                  className="table-row-hover p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 row-contain"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="text-sm font-semibold truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {role.name}
                      </span>
                      <StatusBadge
                        variant={isActiveRole ? 'success' : 'danger'}
                        dot
                      >
                        {isActiveRole ? 'Active' : 'Inactive'}
                      </StatusBadge>
                    </div>
                    <p
                      className="text-xs mt-1"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {formatOptionalText(role.description)}
                    </p>
                    <p
                      className="text-xs font-mono-code mt-1 truncate"
                      title={role.id}
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      {role.id}
                    </p>
                  </div>

                  {isActiveRole ? (
                    <button
                      type="button"
                      onClick={() => onJumpToRole(role.id)}
                      className="pressable btn-secondary inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                    >
                      <span>Edit in Role Management</span>
                      <ArrowUpRight
                        className="w-4 h-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                      />
                    </button>
                  ) : (
                    <StatusBadge variant="neutral">
                      Inactive role (read-only)
                    </StatusBadge>
                  )}
                </div>
              );
            })}

            {hasMoreRoles ? (
              <button
                type="button"
                onClick={() =>
                  setRoleLimit((prev) => prev + ROLES_SLICE_STEP)
                }
                className="w-full py-2.5 text-xs font-semibold cursor-pointer hover:underline tabular-nums"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                Show more ({filteredRoles.length - visibleRoles.length}{' '}
                remaining)
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};

export const PermissionInspectorSheet = ({
  open,
  onClose,
  permission,
  service,
}) => {
  const navigate = useNavigate();
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    if (!copiedKey) return undefined;
    const timer = window.setTimeout(() => setCopiedKey(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

  const detailQuery = usePermissionQuery(permission?.id, {
    enabled: Boolean(open && permission?.id),
  });
  const rolesQuery = usePermissionRolesQuery(permission?.id, {
    skipErrorToast: true,
    enabled: Boolean(open && permission?.id),
  });

  const resolvedPermission = detailQuery.data || permission;
  const grantingRoles = Array.isArray(rolesQuery.data) ? rolesQuery.data : [];
  const isRolesRestricted = rolesQuery.error?.status === 403;

  const handleCopyKey = async () => {
    if (!resolvedPermission?.name) return;
    const ok = await copyToClipboard(resolvedPermission.name);
    if (ok) {
      setCopiedKey(true);
      toast.success(`Copied ${resolvedPermission.name}`);
    } else {
      toast.error('Clipboard access failed. Please copy manually.');
    }
  };

  const handleJumpToRole = (roleId) => {
    if (!roleId) return;
    onClose?.();
    navigate({
      to: '/access',
      search: { mode: 'roles', roleId, userId: '' },
    });
  };

  return (
    <ResponsiveModal
      open={Boolean(open && resolvedPermission)}
      onClose={onClose}
      title="Permission Coverage & Metadata"
      icon={KeyRound}
      maxWidth="620px"
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onClose?.()}
            className="pressable btn-primary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer shrink-0"
          >
            Close
          </button>
        </div>
      }
    >
      {resolvedPermission ? (
        <PermissionInspectorBody
          key={resolvedPermission.id}
          resolvedPermission={resolvedPermission}
          service={service}
          grantingRoles={grantingRoles}
          rolesLoading={rolesQuery.isLoading}
          isRolesRestricted={isRolesRestricted}
          copiedKey={copiedKey}
          onCopyKey={handleCopyKey}
          onJumpToRole={handleJumpToRole}
        />
      ) : null}
    </ResponsiveModal>
  );
};

export default PermissionInspectorSheet;
