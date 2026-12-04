import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Edit3,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuthUsersQuery } from '../../app/query/useAuthQueries';
import { useRolePermissionsQuery } from '../../app/query/useRolesQueries';
import { useRoleUsersQuery } from '../../app/query/useUserRolesQueries';
import {
  ACM_PERMISSIONS,
  ICON_STROKE,
  copyToClipboard,
  formatIsoTimestamp,
  formatOptionalText,
  shortUuid,
} from '../../utils/rbacHelpers';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { StatusBadge } from '../ui/StatusBadge';

const LIST_SLICE_STEP = 25;

const RoleInspectorBody = ({
  role,
  serviceById,
  permissions,
  permissionsLoading,
  permissionsRestricted,
  assignedUsers,
  usersLoading,
  usersRestricted,
  authUsers,
  copiedId,
  onCopyRoleId,
  onClose,
}) => {
  const [permsExpanded, setPermsExpanded] = useState(true);
  const [usersExpanded, setUsersExpanded] = useState(true);
  const [permLimit, setPermLimit] = useState(LIST_SLICE_STEP);
  const [userLimit, setUserLimit] = useState(LIST_SLICE_STEP);

  const { register, control } = useForm({
    defaultValues: { permQuery: '', userQuery: '' },
    mode: 'onTouched',
  });

  const permQuery = (useWatch({ control, name: 'permQuery' }) ?? '')
    .trim()
    .toLowerCase();
  const userQuery = (useWatch({ control, name: 'userQuery' }) ?? '')
    .trim()
    .toLowerCase();

  const filteredPermissions = !permQuery
    ? permissions
    : permissions.filter((p) => {
        const svc = serviceById[p.service_id];
        return (
          p.name?.toLowerCase().includes(permQuery) ||
          p.description?.toLowerCase().includes(permQuery) ||
          svc?.name?.toLowerCase().includes(permQuery)
        );
      });

  const visiblePermissions = filteredPermissions.slice(0, permLimit);
  const hasMorePerms = filteredPermissions.length > visiblePermissions.length;

  const filteredUsers = !userQuery
    ? assignedUsers
    : assignedUsers.filter((assignment) => {
        const profile = authUsers.find(
          (u) => u.user_id?.toLowerCase() === assignment.user_id?.toLowerCase(),
        );
        return (
          assignment.user_id?.toLowerCase().includes(userQuery) ||
          profile?.username?.toLowerCase().includes(userQuery) ||
          profile?.email?.toLowerCase().includes(userQuery)
        );
      });

  const visibleUsers = filteredUsers.slice(0, userLimit);
  const hasMoreUsers = filteredUsers.length > visibleUsers.length;

  const permCountLabel = permissionsRestricted
    ? 'Restricted'
    : permissionsLoading
      ? 'Loading…'
      : permQuery
        ? `${filteredPermissions.length} / ${permissions.length}`
        : `${permissions.length} total`;

  const userCountLabel = usersRestricted
    ? 'Restricted'
    : usersLoading
      ? 'Loading…'
      : userQuery
        ? `${filteredUsers.length} / ${assignedUsers.length}`
        : `${assignedUsers.length} assigned`;

  return (
    <div className="space-y-5">
      {/* Compact Identity & Summary Strip */}
      <div
        className="rounded-xl border px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-separator)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            variant={role.is_active !== false ? 'success' : 'danger'}
            dot
          >
            {role.is_active !== false ? 'Active' : 'Inactive'}
          </StatusBadge>
          <StatusBadge variant={permissionsRestricted ? 'warning' : 'neutral'}>
            {permissionsRestricted ? (
              'Permissions: Restricted'
            ) : (
              <>
                <span className="tabular-nums">
                  {permissionsLoading ? '…' : permissions.length}
                </span>{' '}
                Permission(s)
              </>
            )}
          </StatusBadge>
          <StatusBadge variant={usersRestricted ? 'warning' : 'neutral'}>
            {usersRestricted ? (
              'Users: Restricted'
            ) : (
              <>
                <span className="tabular-nums">
                  {usersLoading ? '…' : assignedUsers.length}
                </span>{' '}
                User(s)
              </>
            )}
          </StatusBadge>
        </div>

        <div
          className="flex items-center justify-between md:justify-end gap-2.5 min-w-0 pt-2.5 md:pt-0 border-t md:border-t-0"
          style={{ borderColor: 'var(--border-separator)' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="text-xs font-medium shrink-0"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Role UUID
            </span>
            <code
              className="text-xs font-mono-code truncate"
              title={role.id}
              style={{ color: 'var(--text-primary)' }}
            >
              {role.id}
            </code>
          </div>
          <button
            type="button"
            onClick={onCopyRoleId}
            className="pressable btn-secondary inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium cursor-pointer shrink-0"
          >
            {copiedId ? (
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
            <span>{copiedId ? 'Copied' : 'Copy UUID'}</span>
          </button>
        </div>
      </div>

      {/* Desktop Two-Column Split Workspace / Mobile Collapsible Accordions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Pane: Granted Permissions */}
        <section
          aria-label="Granted Permissions"
          className="lg:col-span-7 rounded-xl border overflow-hidden flex flex-col"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-separator)',
          }}
        >
          <button
            type="button"
            onClick={() => setPermsExpanded((prev) => !prev)}
            aria-expanded={permsExpanded}
            className={`lg:hidden w-full min-h-[44px] px-4 py-3 ${permsExpanded ? 'border-b' : ''} flex items-center justify-between gap-2 cursor-pointer text-left`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
            }}
          >
            <span
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Granted Permissions
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className="text-xs tabular-nums"
                style={{ color: 'var(--text-tertiary)' }}
              >
                {permCountLabel}
              </span>
              <ChevronDown
                data-open={permsExpanded ? 'true' : 'false'}
                className="accordion-chevron w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                style={{ color: 'var(--text-tertiary)' }}
                aria-hidden="true"
              />
            </span>
          </button>

          <div
            className="hidden lg:flex px-4 py-3 border-b items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
            }}
          >
            <h4
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Granted Permissions
            </h4>
            <span
              className="text-xs tabular-nums"
              style={{ color: 'var(--text-tertiary)' }}
            >
              {permCountLabel}
            </span>
          </div>

          <div
            className="accordion-content accordion-desktop-open"
            data-open={permsExpanded ? 'true' : 'false'}
          >
            <div className="accordion-inner">
              {!permissionsRestricted &&
              !permissionsLoading &&
              permissions.length > 6 ? (
                <div
                  className="p-3 border-b"
                  style={{
                    borderColor: 'var(--border-separator)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={ICON_STROKE}
                      style={{ color: 'var(--text-tertiary)' }}
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      placeholder="Filter granted permissions..."
                      {...register('permQuery', {
                        onChange: () => setPermLimit(LIST_SLICE_STEP),
                      })}
                      className="input-control w-full h-9 pl-8 pr-3 rounded-lg text-[16px] sm:text-xs"
                    />
                  </div>
                </div>
              ) : null}

              {permissionsRestricted ? (
                <div className="p-4">
                  <div
                    className="p-4 rounded-xl border text-sm"
                    style={{
                      backgroundColor: 'var(--status-warning-bg)',
                      borderColor: 'var(--status-warning-border)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Permission assignments require{' '}
                    <code
                      className="font-mono-code text-xs"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {ACM_PERMISSIONS.ROLE_PERMISSIONS_LIST}
                    </code>
                    .
                  </div>
                </div>
              ) : permissionsLoading ? (
                <p
                  className="text-sm p-4"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Loading granted permissions…
                </p>
              ) : filteredPermissions.length === 0 ? (
                <p
                  className="text-sm leading-normal p-4"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {permissions.length === 0
                    ? 'This role currently has 0 granted permissions. Use “Edit Access Permissions” to assign capabilities.'
                    : 'No granted permissions match your filter.'}
                </p>
              ) : (
                <div
                  className="lg:max-h-[400px] lg:overflow-y-auto divide-y"
                  style={{ borderColor: 'var(--border-separator)' }}
                >
                  {visiblePermissions.map((p) => {
                    const svc = serviceById[p.service_id];
                    const desc = formatOptionalText(p.description);
                    return (
                      <div
                        key={p.id}
                        className="table-row-hover px-4 py-3 row-contain"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p
                            className="text-[13px] font-semibold font-mono-code wrap-anywhere leading-snug"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {p.name}
                          </p>
                          <StatusBadge
                            variant={
                              p.is_active !== false ? 'success' : 'danger'
                            }
                            dot
                            className="shrink-0"
                          >
                            {p.is_active !== false ? 'Active' : 'Inactive'}
                          </StatusBadge>
                        </div>
                        <div
                          className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <span title={desc}>{desc}</span>
                          {svc ? (
                            <>
                              <span
                                aria-hidden="true"
                                style={{ color: 'var(--text-tertiary)' }}
                              >
                                ·
                              </span>
                              <span
                                className="font-medium shrink-0"
                                style={{ color: 'var(--text-tertiary)' }}
                              >
                                {svc.name}
                              </span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}

                  {hasMorePerms ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPermLimit((prev) => prev + LIST_SLICE_STEP)
                      }
                      className="w-full py-2.5 text-xs font-semibold cursor-pointer hover:underline tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      Show more (
                      {filteredPermissions.length - visiblePermissions.length}{' '}
                      remaining)
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right Pane: Assigned Users */}
        <section
          aria-label="Assigned Users"
          className="lg:col-span-5 rounded-xl border overflow-hidden flex flex-col"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-separator)',
          }}
        >
          <button
            type="button"
            onClick={() => setUsersExpanded((prev) => !prev)}
            aria-expanded={usersExpanded}
            className={`lg:hidden w-full min-h-[44px] px-4 py-3 ${usersExpanded ? 'border-b' : ''} flex items-center justify-between gap-2 cursor-pointer text-left`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
            }}
          >
            <span
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Assigned Users
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className="text-xs tabular-nums"
                style={{ color: 'var(--text-tertiary)' }}
              >
                {userCountLabel}
              </span>
              <ChevronDown
                data-open={usersExpanded ? 'true' : 'false'}
                className="accordion-chevron w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                style={{ color: 'var(--text-tertiary)' }}
                aria-hidden="true"
              />
            </span>
          </button>

          <div
            className="hidden lg:flex px-4 py-3 border-b items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
            }}
          >
            <h4
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Assigned Users
            </h4>
            <span
              className="text-xs tabular-nums"
              style={{ color: 'var(--text-tertiary)' }}
            >
              {userCountLabel}
            </span>
          </div>

          <div
            className="accordion-content accordion-desktop-open"
            data-open={usersExpanded ? 'true' : 'false'}
          >
            <div className="accordion-inner">
              {!usersRestricted && !usersLoading && assignedUsers.length > 6 ? (
                <div
                  className="p-3 border-b"
                  style={{
                    borderColor: 'var(--border-separator)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={ICON_STROKE}
                      style={{ color: 'var(--text-tertiary)' }}
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      placeholder="Filter assigned users..."
                      {...register('userQuery', {
                        onChange: () => setUserLimit(LIST_SLICE_STEP),
                      })}
                      className="input-control w-full h-9 pl-8 pr-3 rounded-lg text-[16px] sm:text-xs"
                    />
                  </div>
                </div>
              ) : null}

              {usersRestricted ? (
                <div className="p-4">
                  <div
                    className="p-4 rounded-xl border text-sm"
                    style={{
                      backgroundColor: 'var(--status-warning-bg)',
                      borderColor: 'var(--status-warning-border)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Assigned users require{' '}
                    <code
                      className="font-mono-code text-xs"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {ACM_PERMISSIONS.ROLE_USERS_LIST}
                    </code>
                    .
                  </div>
                </div>
              ) : usersLoading ? (
                <p
                  className="text-sm p-4"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Loading assigned users…
                </p>
              ) : filteredUsers.length === 0 ? (
                <p
                  className="text-sm p-4"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {assignedUsers.length === 0
                    ? 'No users are currently assigned to this role.'
                    : 'No assigned users match your filter.'}
                </p>
              ) : (
                <div
                  className="lg:max-h-[400px] lg:overflow-y-auto divide-y"
                  style={{ borderColor: 'var(--border-separator)' }}
                >
                  {visibleUsers.map((assignment) => {
                    const profile = authUsers.find(
                      (u) =>
                        u.user_id?.toLowerCase() ===
                        assignment.user_id?.toLowerCase(),
                    );
                    return (
                      <div
                        key={assignment.user_id}
                        className="table-row-hover px-4 py-3 space-y-2.5 row-contain"
                      >
                        <div className="min-w-0">
                          {profile ? (
                            <p
                              className="text-sm font-semibold truncate"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {profile.username}{' '}
                              <span
                                className="text-xs font-normal"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                ({profile.email})
                              </span>
                            </p>
                          ) : null}
                          <p
                            className="text-xs font-mono-code truncate mt-0.5"
                            title={assignment.user_id}
                            style={{
                              color: profile
                                ? 'var(--text-tertiary)'
                                : 'var(--text-primary)',
                            }}
                          >
                            {assignment.user_id}
                          </p>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <p
                            className="text-xs tabular-nums"
                            title={assignment.assigned_at}
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            Assigned{' '}
                            {formatIsoTimestamp(assignment.assigned_at)}
                          </p>
                          <Link
                            to="/access"
                            search={{
                              mode: 'users',
                              roleId: '',
                              userId: assignment.user_id,
                            }}
                            onClick={() => onClose?.()}
                            className="pressable btn-secondary inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-[32px] sm:h-8 w-full sm:w-auto px-2.5 rounded-lg text-xs font-medium shrink-0"
                          >
                            <span>Manage User</span>
                            <ArrowUpRight
                              className="w-3.5 h-3.5 shrink-0"
                              strokeWidth={ICON_STROKE}
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </div>
                    );
                  })}

                  {hasMoreUsers ? (
                    <button
                      type="button"
                      onClick={() =>
                        setUserLimit((prev) => prev + LIST_SLICE_STEP)
                      }
                      className="w-full py-2.5 text-xs font-semibold cursor-pointer hover:underline tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      Show more (
                      {filteredUsers.length - visibleUsers.length} remaining)
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export const RoleInspectorSheet = ({
  open,
  role = null,
  serviceById = {},
  onClose,
  onEdit,
  onClone,
  onDelete,
}) => {
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (!copiedId) return undefined;
    const timer = window.setTimeout(() => setCopiedId(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copiedId]);

  const roleId = role?.id || '';
  const permissionsQuery = useRolePermissionsQuery(roleId, {
    enabled: Boolean(open && roleId),
    skipErrorToast: true,
  });
  const usersQuery = useRoleUsersQuery(roleId, {
    enabled: Boolean(open && roleId),
    skipErrorToast: true,
  });
  const authUsersQuery = useAuthUsersQuery({
    enabled: Boolean(open && roleId),
    skipErrorToast: true,
  });

  const permissions = Array.isArray(permissionsQuery.data)
    ? permissionsQuery.data
    : [];
  const assignedUsers = Array.isArray(usersQuery.data) ? usersQuery.data : [];
  const authUsers = Array.isArray(authUsersQuery.data)
    ? authUsersQuery.data
    : [];
  const permissionsRestricted = permissionsQuery.error?.status === 403;
  const usersRestricted = usersQuery.error?.status === 403;

  const handleCopyRoleId = async () => {
    if (!role?.id) return;
    const ok = await copyToClipboard(role.id);
    if (ok) {
      setCopiedId(true);
      toast.success(`Copied ${shortUuid(role.id)}`);
    } else {
      toast.error('Clipboard access failed. Please copy manually.');
    }
  };

  return (
    <ResponsiveModal
      open={Boolean(open && role)}
      onClose={onClose}
      title={role?.name || 'Role Details'}
      subtitle={role ? formatOptionalText(role.description) : undefined}
      icon={Shield}
      maxWidth="920px"
      footer={
        role ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-3 sm:flex sm:items-center gap-2">
              <button
                type="button"
                onClick={() => onEdit?.(role)}
                className="pressable btn-secondary inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] sm:h-9 px-3.5 rounded-xl text-sm font-medium cursor-pointer"
              >
                <Edit3
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={ICON_STROKE}
                  aria-hidden="true"
                />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onClone?.(role)}
                className="pressable btn-secondary inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] sm:h-9 px-3.5 rounded-xl text-sm font-medium cursor-pointer"
              >
                <Copy
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={ICON_STROKE}
                  aria-hidden="true"
                />
                <span>Clone</span>
              </button>
              <span
                className="hidden sm:block w-px h-5 mx-1 shrink-0"
                style={{ backgroundColor: 'var(--border-separator)' }}
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => onDelete?.(role)}
                className="pressable btn-danger inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] sm:h-9 px-3.5 rounded-xl text-sm font-medium cursor-pointer"
              >
                <Trash2
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={ICON_STROKE}
                  aria-hidden="true"
                />
                <span>Delete</span>
              </button>
            </div>
            <Link
              to="/access"
              search={{ mode: 'roles', roleId: role.id, userId: '' }}
              onClick={() => onClose?.()}
              className="pressable btn-primary inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[36px] sm:h-9 w-full sm:w-auto px-4 rounded-xl text-sm font-semibold shrink-0"
            >
              <span>Edit Access Permissions</span>
              <ArrowUpRight
                className="w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
            </Link>
          </div>
        ) : null
      }
    >
      {role ? (
        <RoleInspectorBody
          key={role.id}
          role={role}
          serviceById={serviceById}
          permissions={permissions}
          permissionsLoading={permissionsQuery.isLoading}
          permissionsRestricted={permissionsRestricted}
          assignedUsers={assignedUsers}
          usersLoading={usersQuery.isLoading}
          usersRestricted={usersRestricted}
          authUsers={authUsers}
          copiedId={copiedId}
          onCopyRoleId={handleCopyRoleId}
          onClose={onClose}
        />
      ) : null}
    </ResponsiveModal>
  );
};

export default RoleInspectorSheet;
