import { useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  ChevronDown,
  RefreshCw,
  Search,
  Trash2,
  User,
  UserCheck,
} from 'lucide-react';
import { useRolePermissionsQuery } from '../../app/query/useRolesQueries';
import {
  useAssignUserRoleMutation,
  useRemoveUserRoleMutation,
  useUserRoleQuery,
} from '../../app/query/useUserRolesQueries';
import {
  ACM_PERMISSIONS,
  ICON_STROKE,
  UUID_REGEX,
  extractErrorMessage,
  formatIsoTimestamp,
  formatOptionalText,
  groupPermissionsByService,
  shortUuid,
} from '../../utils/rbacHelpers';
import { ConfirmActionModal } from '../ui/ConfirmActionModal';
import { CopyChip } from '../ui/CopyChip';
import { EmptyState } from '../ui/EmptyState';
import { PaginationBar } from '../ui/PaginationBar';
import { RestrictedAccessState } from '../ui/RestrictedAccessState';
import { SearchableCombobox } from '../ui/SearchableCombobox';
import { SelectControl } from '../ui/SelectControl';
import { SkeletonTable } from '../ui/SkeletonTable';
import { StatusBadge } from '../ui/StatusBadge';

const UserDirectoryCard = ({
  authUsers,
  authUsersLoading,
  authUsersError,
  onRetryAuthUsers,
  activeUserId,
  validAuthUserId,
  onSelectUser,
}) => {
  const searchInputId = useId();
  const [manualError, setManualError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const { control, reset, handleSubmit } = useForm({
    defaultValues: { userQuery: '' },
    mode: 'onTouched',
  });

  const watchedQuery = useWatch({ control, name: 'userQuery' }) ?? '';
  const trimmedQuery = watchedQuery.trim();
  const normalizedQuery = trimmedQuery.toLowerCase();

  const sortedUsers = [...authUsers].sort((a, b) => {
    const aSelf =
      validAuthUserId &&
      a.user_id?.toLowerCase() === validAuthUserId.toLowerCase();
    const bSelf =
      validAuthUserId &&
      b.user_id?.toLowerCase() === validAuthUserId.toLowerCase();
    if (aSelf && !bSelf) return -1;
    if (!aSelf && bSelf) return 1;
    return (a.username || a.email || '').localeCompare(
      b.username || b.email || '',
    );
  });

  const filteredUsers = !normalizedQuery
    ? sortedUsers
    : sortedUsers.filter(
      (u) =>
        u.username?.toLowerCase().includes(normalizedQuery) ||
        u.email?.toLowerCase().includes(normalizedQuery) ||
        u.user_id?.toLowerCase().includes(normalizedQuery),
    );

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedUsers = filteredUsers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const queryIsExactUuid = UUID_REGEX.test(trimmedQuery);
  const queryAlreadyListed =
    queryIsExactUuid &&
    authUsers.some(
      (u) => u.user_id?.toLowerCase() === trimmedQuery.toLowerCase(),
    );

  const onFallbackSubmit = (values) => {
    const candidate = (values.userQuery || '').trim();
    if (!UUID_REGEX.test(candidate)) {
      setManualError('Enter a valid user UUID');
      return;
    }
    setManualError('');
    onSelectUser?.(candidate);
  };

  return (
    <div
      className="rounded-2xl border p-4 sm:p-6 space-y-4"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-separator)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2
              className="text-lg font-semibold leading-[1.3]"
              style={{ color: 'var(--text-primary)' }}
            >
              Authenticated Users
            </h2>
            {!authUsersLoading && !authUsersError ? (
              <StatusBadge variant="neutral">
                <span className="tabular-nums">{authUsers.length}</span> users
              </StatusBadge>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          disabled={authUsersLoading}
          onClick={() => onRetryAuthUsers?.()}
          className="pressable btn-secondary inline-flex items-center justify-center gap-2 min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0 disabled:opacity-50"
        >
          <RefreshCw
            className={`w-4 h-4 shrink-0 ${authUsersLoading ? 'animate-spin' : ''}`}
            strokeWidth={ICON_STROKE}
            aria-hidden="true"
          />
          <span>Refresh Users</span>
        </button>
      </div>

      {/* RHF Search / Fallback UUID Lookup */}
      <form
        onSubmit={handleSubmit(onFallbackSubmit)}
        noValidate
        className="space-y-2"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 min-w-0 relative">
            <label htmlFor={searchInputId} className="sr-only">
              Search users by username, email, or UUID
            </label>
            <Search
              className="w-4 h-4 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={ICON_STROKE}
              style={{ color: 'var(--text-tertiary)' }}
              aria-hidden="true"
            />
            <Controller
              name="userQuery"
              control={control}
              render={({ field }) => (
                <input
                  id={searchInputId}
                  type="search"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={
                    authUsersError
                      ? 'Enter user UUID...'
                      : 'Search by username, email, or UUID...'
                  }
                  {...field}
                  value={field.value ?? ''}
                  onChange={(event) => {
                    field.onChange(event);
                    if (manualError) setManualError('');
                    setPage(1);
                  }}
                  className="input-control w-full min-h-[44px] sm:h-10 pl-9 pr-3 rounded-xl text-[16px] sm:text-sm"
                />
              )}
            />
          </div>

          {queryIsExactUuid && (!queryAlreadyListed || authUsersError) ? (
            <button
              type="submit"
              className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer shrink-0"
            >
              Lookup {shortUuid(trimmedQuery)}
            </button>
          ) : authUsersError ? (
            <button
              type="submit"
              className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer shrink-0"
            >
              Lookup User
            </button>
          ) : null}

          {trimmedQuery.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setManualError('');
                setPage(1);
                reset({ userQuery: '' });
              }}
              className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
            >
              Clear
            </button>
          ) : null}
        </div>

        {manualError ? (
          <p
            role="alert"
            className="text-xs font-medium"
            style={{ color: 'var(--status-danger)' }}
          >
            {manualError}
          </p>
        ) : null}
      </form>

      {/* Auto-Fetched User Directory */}
      {authUsersLoading ? (
        <SkeletonTable rows={3} />
      ) : authUsersError ? (
        <div
          className="rounded-xl border p-4 flex items-center justify-between gap-3 text-sm"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-separator)',
            color: 'var(--text-secondary)',
          }}
        >
          <span>Unable to load users.</span>
          <button
            type="button"
            onClick={() => onRetryAuthUsers?.()}
            className="pressable btn-secondary h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div
          className="rounded-xl border p-4 text-sm text-center"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-separator)',
            color: 'var(--text-secondary)',
          }}
        >
          {authUsers.length === 0
            ? 'No users found.'
            : 'No users match your search query.'}
        </div>
      ) : (
        <div className="space-y-3">
          <div
            className="rounded-xl border divide-y max-h-[340px] overflow-y-auto"
            style={{
              borderColor: 'var(--border-separator)',
              backgroundColor: 'var(--bg-base)',
            }}
          >
            {pagedUsers.map((entry) => {
              const isSelected =
                activeUserId &&
                entry.user_id?.toLowerCase() === activeUserId.toLowerCase();
              const isSelf =
                validAuthUserId &&
                entry.user_id?.toLowerCase() === validAuthUserId.toLowerCase();

              return (
                <button
                  key={entry.user_id}
                  type="button"
                  onClick={() => onSelectUser?.(entry.user_id)}
                  className="pressable row-contain w-full text-left px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--bg-elevated)'
                      : 'var(--bg-surface)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--accent-primary)'
                          : 'var(--bg-elevated)',
                        color: isSelected
                          ? 'var(--accent-primary-fg)'
                          : 'var(--text-secondary)',
                      }}
                    >
                      <User
                        className="w-4 h-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="text-sm font-semibold truncate"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {entry.username || entry.email}
                        </span>
                        {isSelf ? (
                          <StatusBadge variant="accent">My Account</StatusBadge>
                        ) : null}
                      </div>
                      <p
                        className="text-xs truncate mt-0.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {entry.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="text-xs font-mono-code"
                      title={entry.user_id}
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      {shortUuid(entry.user_id)}
                    </span>
                    {isSelected ? (
                      <StatusBadge variant="success" dot>
                        Selected
                      </StatusBadge>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          <PaginationBar
            totalItems={filteredUsers.length}
            page={currentPage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
            itemLabel="users"
          />
        </div>
      )}
    </div>
  );
};

const UserRoleAssignmentSection = ({
  activeUserId,
  userProfile,
  currentAssignment,
  roles,
  services,
  isSelfTarget,
  onJumpToRole,
}) => {
  const assignMutation = useAssignUserRoleMutation();
  const removeMutation = useRemoveUserRoleMutation();
  const rolePermsQuery = useRolePermissionsQuery(currentAssignment?.role_id, {
    skipErrorToast: true,
    enabled: Boolean(currentAssignment?.role_id),
  });

  const [actionError, setActionError] = useState('');
  const [removeModalOpen, setRemoveModalOpen] = useState(false);
  const [pendingSelfReplaceRoleId, setPendingSelfReplaceRoleId] = useState('');
  const [inheritedAccordions, setInheritedAccordions] = useState({});

  const rolesById = {};
  for (const r of roles) {
    if (r?.id) rolesById[r.id] = r;
  }

  const currentAssignedRole = currentAssignment?.role_id
    ? rolesById[currentAssignment.role_id] || null
    : null;

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { roleId: '' },
    mode: 'onTouched',
  });

  const inheritedList = Array.isArray(rolePermsQuery.data)
    ? rolePermsQuery.data
    : [];
  const inheritedGroups = groupPermissionsByService(inheritedList, services);

  const isInheritedOpen = (serviceId) => {
    if (Object.prototype.hasOwnProperty.call(inheritedAccordions, serviceId)) {
      return inheritedAccordions[serviceId];
    }
    return inheritedGroups.length <= 3;
  };

  const toggleInheritedAccordion = (serviceId) => {
    const currentlyOpen = isInheritedOpen(serviceId);
    setInheritedAccordions((prev) => ({
      ...prev,
      [serviceId]: !currentlyOpen,
    }));
  };

  const roleComboOptions = roles.map((r) => ({
    value: r.id,
    label: r.name,
  }));

  const performAssign = async (roleId) => {
    setActionError('');
    try {
      await assignMutation.mutateAsync({
        userId: activeUserId,
        payload: {
          user_id: activeUserId,
          role_id: roleId,
        },
      });
      reset({ roleId: '' });
      setPendingSelfReplaceRoleId('');
    } catch (err) {
      setActionError(extractErrorMessage(err));
      setPendingSelfReplaceRoleId('');
    }
  };

  const onAssignSubmit = async (values) => {
    if (!values.roleId) return;
    if (
      isSelfTarget &&
      currentAssignment &&
      values.roleId !== currentAssignment.role_id
    ) {
      setPendingSelfReplaceRoleId(values.roleId);
      return;
    }
    await performAssign(values.roleId);
  };

  const handleConfirmRemove = async () => {
    setActionError('');
    try {
      await removeMutation.mutateAsync(activeUserId);
      setRemoveModalOpen(false);
    } catch (err) {
      setActionError(extractErrorMessage(err));
      setRemoveModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Card 2: User Role Assignment */}
      <div
        className="rounded-2xl border p-4 sm:p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                className="text-lg font-semibold leading-[1.3]"
                style={{ color: 'var(--text-primary)' }}
              >
                {userProfile?.username || 'User Role Assignment'}
              </h2>
              {isSelfTarget ? (
                <StatusBadge variant="accent">Your Account</StatusBadge>
              ) : null}
            </div>
            {userProfile?.email ? (
              <p
                className="text-sm"
                style={{ color: 'var(--text-secondary)' }}
              >
                {userProfile.email}
              </p>
            ) : null}
            <CopyChip
              value={activeUserId}
              displayValue={activeUserId}
              label="Copy user UUID"
            />
          </div>
          <StatusBadge variant={currentAssignment ? 'success' : 'neutral'} dot>
            {currentAssignment
              ? `Assigned: ${currentAssignedRole?.name || 'Active Role'}`
              : 'Unassigned'}
          </StatusBadge>
        </div>

        {currentAssignment ? (
          <div
            className="rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--bg-elevated)' }}
          >
            <div className="min-w-0 space-y-1">
              <p
                className="text-base font-semibold leading-[1.4] truncate"
                title={currentAssignedRole?.name || 'Active Role'}
                style={{ color: 'var(--text-primary)' }}
              >
                {currentAssignedRole?.name || 'Active Role'}
              </p>
              <div
                className="flex items-center gap-3 flex-wrap text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span
                  className="font-mono-code"
                  title={currentAssignment.role_id}
                >
                  {shortUuid(currentAssignment.role_id)}
                </span>
                <span
                  className="tabular-nums"
                  title={currentAssignment.assigned_at}
                >
                  Assigned {formatIsoTimestamp(currentAssignment.assigned_at)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={removeMutation.isPending}
              onClick={() => setRemoveModalOpen(true)}
              className="pressable btn-danger inline-flex items-center justify-center gap-2 min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0 disabled:opacity-50"
            >
              <Trash2
                className="w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
              <span>Remove Role</span>
            </button>
          </div>
        ) : (
          <div
            className="rounded-xl p-4 text-sm"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            This user currently has no active role assigned. Select a role below
            to grant access.
          </div>
        )}

        {actionError ? (
          <div
            role="alert"
            className="rounded-xl border p-3 text-sm"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              borderColor: 'var(--status-danger-border)',
              color: 'var(--status-danger)',
            }}
          >
            {actionError}
          </div>
        ) : null}

        {/* Assign / Replace Role Form */}
        <form
          onSubmit={handleSubmit(onAssignSubmit)}
          noValidate
          className="space-y-2 pt-4 border-t"
          style={{ borderColor: 'var(--border-separator)' }}
        >
          <label
            htmlFor="user-assign-role-select"
            className="block text-xs font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            {currentAssignment
              ? 'Replace Active Role (1 Active Role Per User)'
              : 'Assign Active Role'}
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <Controller
              name="roleId"
              control={control}
              rules={{ required: 'Select a role to assign' }}
              render={({ field }) =>
                roles.length > 15 ? (
                  <div className="flex-1 min-w-0">
                    <SearchableCombobox
                      id="user-assign-role-select"
                      options={roleComboOptions}
                      value={field.value ?? ''}
                      hasError={Boolean(errors.roleId)}
                      onChange={(nextId) => field.onChange(nextId)}
                      placeholder="Select an active role..."
                      searchPlaceholder="Filter roles..."
                    />
                  </div>
                ) : (
                  <SelectControl
                    id="user-assign-role-select"
                    className="flex-1"
                    aria-invalid={Boolean(errors.roleId)}
                    style={{
                      borderColor: errors.roleId
                        ? 'var(--status-danger-border)'
                        : undefined,
                    }}
                    {...field}
                    value={field.value ?? ''}
                  >
                    <option value="">Select an active role...</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </SelectControl>
                )
              }
            />
            <button
              type="submit"
              disabled={isSubmitting || assignMutation.isPending}
              className="pressable btn-primary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer shrink-0 disabled:opacity-50"
            >
              {assignMutation.isPending || isSubmitting
                ? 'Saving…'
                : currentAssignment
                  ? 'Replace Role'
                  : 'Assign Role'}
            </button>
          </div>
          {errors.roleId ? (
            <p
              role="alert"
              className="text-xs font-medium"
              style={{ color: 'var(--status-danger)' }}
            >
              {errors.roleId.message}
            </p>
          ) : null}
        </form>
      </div>

      {/* Card 3: Inherited Effective Permissions */}
      {currentAssignment ? (
        <div
          className="rounded-2xl border p-4 sm:p-6 space-y-4"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-separator)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  className="text-lg font-semibold leading-[1.3]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Inherited Effective Permissions
                </h3>
                <StatusBadge variant="neutral">
                  Read-Only · Role Inheritance
                </StatusBadge>
              </div>
            </div>
            {currentAssignedRole ? (
              <button
                type="button"
                onClick={() => onJumpToRole?.(currentAssignment.role_id)}
                className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
              >
                Edit Role Permissions
              </button>
            ) : null}
          </div>

          {rolePermsQuery.isError ? (
            <div
              className="rounded-xl border p-4 text-sm"
              style={{
                backgroundColor: 'var(--status-warning-bg)',
                borderColor: 'var(--status-warning-border)',
                color: 'var(--text-secondary)',
              }}
            >
              Inherited permissions require{' '}
              <code
                className="font-mono-code text-xs"
                style={{ color: 'var(--text-primary)' }}
              >
                {ACM_PERMISSIONS.ROLE_PERMISSIONS_LIST}
              </code>
              .
            </div>
          ) : rolePermsQuery.isLoading ? (
            <SkeletonTable rows={3} />
          ) : inheritedGroups.length === 0 ? (
            <p
              className="text-sm p-4 rounded-xl"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              This role currently grants 0 permissions.
            </p>
          ) : (
            <div className="space-y-4">
              {inheritedGroups.map(({ service, permissions }) => {
                const expanded = isInheritedOpen(service.id);
                return (
                  <div
                    key={service.id}
                    className="rounded-xl border overflow-hidden"
                    style={{ borderColor: 'var(--border-separator)' }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleInheritedAccordion(service.id)}
                      aria-expanded={expanded}
                      className="w-full px-4 py-3 text-xs font-semibold uppercase tracking-wider flex items-center justify-between gap-2 cursor-pointer text-left"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderBottom: expanded
                          ? '1px solid var(--border-separator)'
                          : 'none',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span className="truncate">
                        {service.name} ({service.identifier})
                      </span>
                      <span className="inline-flex items-center gap-2 shrink-0">
                        <span className="tabular-nums font-medium">
                          {permissions.length}
                        </span>
                        <ChevronDown
                          data-open={expanded ? 'true' : 'false'}
                          className="accordion-chevron w-4 h-4 shrink-0"
                          strokeWidth={ICON_STROKE}
                          style={{ color: 'var(--text-tertiary)' }}
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                    <div
                      className="accordion-content"
                      data-open={expanded ? 'true' : 'false'}
                    >
                      <div className="accordion-inner">
                        <div
                          className="divide-y"
                          style={{ borderColor: 'var(--border-separator)' }}
                        >
                          {permissions.map((perm) => (
                            <div
                              key={perm.id}
                              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 row-contain"
                            >
                              <div className="min-w-0">
                                <span className="text-sm font-semibold font-mono-code wrap-anywhere">
                                  {perm.name}
                                </span>
                                <p
                                  className="text-xs mt-1"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {formatOptionalText(perm.description)}
                                </p>
                              </div>
                              <StatusBadge
                                variant={
                                  perm.is_active !== false ? 'success' : 'danger'
                                }
                                dot
                              >
                                {perm.is_active !== false
                                  ? 'Inherited'
                                  : 'Inactive'}
                              </StatusBadge>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      <ConfirmActionModal
        open={removeModalOpen}
        onClose={() => setRemoveModalOpen(false)}
        onConfirm={handleConfirmRemove}
        isPending={removeMutation.isPending}
        title="Remove User Role?"
        description={`Remove the active role "${currentAssignedRole?.name || 'Active Role'}" from ${userProfile?.email || activeUserId
          }?`}
        consequences={[
          'This user will become unassigned immediately.',
          `All inherited permissions from "${currentAssignedRole?.name || 'Active Role'}" will be revoked.`,
          ...(isSelfTarget
            ? [
              'This is your own signed-in account. Removing your role may lock you out of administrative screens.',
            ]
            : []),
        ]}
        cancelLabel="Keep Role"
        confirmLabel="Remove Role"
        destructive
      />

      <ConfirmActionModal
        open={Boolean(pendingSelfReplaceRoleId)}
        onClose={() => setPendingSelfReplaceRoleId('')}
        onConfirm={() => performAssign(pendingSelfReplaceRoleId)}
        isPending={assignMutation.isPending}
        title="Replace Your Own Active Role?"
        description={`Replace your current role with "${rolesById[pendingSelfReplaceRoleId]?.name || 'selected role'
          }"?`}
        consequences={[
          'Your active session permissions will change immediately.',
          'If the new role does not grant access control permissions, you may lose access to this console.',
        ]}
        cancelLabel="Keep Current Role"
        confirmLabel="Replace Role"
        destructive
      />
    </div>
  );
};

export const UserRoleManager = ({
  roles = [],
  services = [],
  authUsers = [],
  authUsersLoading = false,
  authUsersError = null,
  onRetryAuthUsers,
  initialUserId = '',
  onUserIdChange,
  authUserId = '',
  onJumpToRole,
}) => {
  const validAuthUserId = UUID_REGEX.test((authUserId || '').trim())
    ? authUserId.trim()
    : '';

  const trimmedInitial = (initialUserId || '').trim();
  const explicitUserId = UUID_REGEX.test(trimmedInitial) ? trimmedInitial : '';

  // Auto-select URL userId, else current signed-in user, else first fetched Auth user
  const activeUserId =
    explicitUserId || validAuthUserId || authUsers[0]?.user_id || '';

  const selectedProfile =
    authUsers.find(
      (u) => u.user_id?.toLowerCase() === activeUserId.toLowerCase(),
    ) || null;

  const userRoleQuery = useUserRoleQuery(activeUserId, {
    skipErrorToast: true,
    enabled: Boolean(activeUserId),
  });

  const isSelfTarget = Boolean(
    validAuthUserId &&
    activeUserId &&
    validAuthUserId.toLowerCase() === activeUserId.toLowerCase(),
  );

  return (
    <div className="space-y-6">
      <UserDirectoryCard
        authUsers={authUsers}
        authUsersLoading={authUsersLoading}
        authUsersError={authUsersError}
        onRetryAuthUsers={onRetryAuthUsers}
        activeUserId={activeUserId}
        validAuthUserId={validAuthUserId}
        onSelectUser={onUserIdChange}
      />

      {!activeUserId ? (
        <EmptyState
          icon={UserCheck}
          title="No User Selected"
          description="Select an authenticated user from the list above to view and manage their role assignment."
        />
      ) : userRoleQuery.isLoading ? (
        <SkeletonTable rows={3} />
      ) : userRoleQuery.isError ? (
        <RestrictedAccessState
          status={userRoleQuery.error?.status || 500}
          title={
            userRoleQuery.error?.status === 403
              ? undefined
              : 'Unable to Load User Role'
          }
          message={
            userRoleQuery.error?.status === 403
              ? undefined
              : extractErrorMessage(userRoleQuery.error)
          }
          requiredPermission={
            userRoleQuery.error?.status === 403
              ? ACM_PERMISSIONS.USER_ROLE_READ
              : undefined
          }
          onRetry={() => userRoleQuery.refetch()}
        />
      ) : (
        <UserRoleAssignmentSection
          key={activeUserId}
          activeUserId={activeUserId}
          userProfile={selectedProfile}
          currentAssignment={userRoleQuery.data ?? null}
          roles={roles}
          services={services}
          isSelfTarget={isSelfTarget}
          onJumpToRole={onJumpToRole}
        />
      )}
    </div>
  );
};

export default UserRoleManager;
