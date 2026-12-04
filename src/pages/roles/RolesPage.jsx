import { useId, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Copy, Edit3, Plus, Search, Shield, Trash2 } from 'lucide-react';
import {
  useDeleteRoleMutation,
  useRolesQuery,
} from '../../app/query/useRolesQueries';
import { useServicesQuery } from '../../app/query/useServicesQueries';
import { RoleFormSheet } from '../../components/roles/RoleFormSheet';
import { RoleInspectorSheet } from '../../components/roles/RoleInspectorSheet';
import { ConfirmActionModal } from '../../components/ui/ConfirmActionModal';
import { CopyChip } from '../../components/ui/CopyChip';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { PaginationBar } from '../../components/ui/PaginationBar';
import { RestrictedAccessState } from '../../components/ui/RestrictedAccessState';
import { SkeletonTable } from '../../components/ui/SkeletonTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  ACM_PERMISSIONS,
  ICON_STROKE,
  extractErrorMessage,
  formatOptionalText,
  shortUuid,
} from '../../utils/rbacHelpers';

export const RolesPage = () => {
  const searchInputId = useId();

  const [formState, setFormState] = useState({
    open: false,
    mode: 'create',
    roleId: null,
    nonce: 0,
  });
  const [inspectorState, setInspectorState] = useState({
    open: false,
    roleId: null,
  });
  const [deleteState, setDeleteState] = useState({
    open: false,
    roleId: null,
    nonce: 0,
  });
  const [deleteError, setDeleteError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const rolesQuery = useRolesQuery();
  const servicesQuery = useServicesQuery({ skipErrorToast: true });
  const deleteRoleMutation = useDeleteRoleMutation();

  const activeRoles = Array.isArray(rolesQuery.data)
    ? rolesQuery.data.filter(
      (r) => r.is_active !== false && r.deleted_at === null,
    )
    : [];

  const services = Array.isArray(servicesQuery.data) ? servicesQuery.data : [];
  const serviceById = {};
  for (const svc of services) {
    if (svc?.id) serviceById[svc.id] = svc;
  }

  const { control, reset } = useForm({
    defaultValues: {
      query: '',
    },
    mode: 'onTouched',
  });

  const watchedQuery = useWatch({ control, name: 'query' }) ?? '';
  const normalizedQuery = watchedQuery.trim().toLowerCase();

  const filteredRoles = activeRoles.filter(
    (role) =>
      !normalizedQuery ||
      role.name?.toLowerCase().includes(normalizedQuery) ||
      role.description?.toLowerCase().includes(normalizedQuery) ||
      role.id?.toLowerCase().includes(normalizedQuery),
  );

  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedRoles = filteredRoles.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const formRole = formState.roleId
    ? activeRoles.find((item) => item.id === formState.roleId) ?? null
    : null;

  const inspectedRole = inspectorState.roleId
    ? activeRoles.find((item) => item.id === inspectorState.roleId) ?? null
    : null;

  const deleteTarget = deleteState.roleId
    ? activeRoles.find((item) => item.id === deleteState.roleId) ?? null
    : null;

  const hasActiveFilters = watchedQuery.trim().length > 0;

  const openCreateSheet = () => {
    setFormState((prev) => ({
      open: true,
      mode: 'create',
      roleId: null,
      nonce: prev.nonce + 1,
    }));
  };

  const openEditSheet = (role) => {
    setFormState((prev) => ({
      open: true,
      mode: 'edit',
      roleId: role.id,
      nonce: prev.nonce + 1,
    }));
  };

  const openCloneSheet = (role) => {
    setFormState((prev) => ({
      open: true,
      mode: 'clone',
      roleId: role.id,
      nonce: prev.nonce + 1,
    }));
  };

  const closeFormSheet = () => {
    setFormState((prev) => ({ ...prev, open: false }));
  };

  const openDeleteModal = (role) => {
    setDeleteError('');
    setDeleteState((prev) => ({
      open: true,
      roleId: role.id,
      nonce: prev.nonce + 1,
    }));
  };

  const closeDeleteModal = () => {
    setDeleteError('');
    setDeleteState((prev) => ({ ...prev, open: false }));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setDeleteError('');
    try {
      await deleteRoleMutation.mutateAsync(deleteTarget.id);
      if (inspectorState.roleId === deleteTarget.id) {
        setInspectorState({ open: false, roleId: null });
      }
      setDeleteState((prev) => ({ ...prev, open: false, roleId: null }));
    } catch (err) {
      setDeleteError(extractErrorMessage(err));
    }
  };

  if (rolesQuery.isError) {
    const status = rolesQuery.error?.status;
    return (
      <div className="space-y-6">
        <PageHeader title="Roles & Role Creation" />
        <RestrictedAccessState
          status={status || 500}
          title={status === 403 ? undefined : 'Unable to Load Roles'}
          message={
            status === 403 ? undefined : extractErrorMessage(rolesQuery.error)
          }
          requiredPermission={
            status === 403 ? ACM_PERMISSIONS.ROLE_LIST : undefined
          }
          onRetry={() => rolesQuery.refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Roles & Role Creation"
        action={
          <button
            type="button"
            onClick={openCreateSheet}
            className="pressable btn-primary inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
          >
            <Plus
              className="w-4 h-4 shrink-0"
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
            />
            <span>Create Role</span>
          </button>
        }
      />

      {/* Unified RHF Search Toolbar */}
      <form
        onSubmit={(e) => e.preventDefault()}
        noValidate
        className="rounded-2xl border p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
        }}
      >
        <div className="relative flex-1 min-w-0">
          <label htmlFor={searchInputId} className="sr-only">
            Search Roles
          </label>
          <Search
            className="w-4 h-4 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={ICON_STROKE}
            style={{ color: 'var(--text-tertiary)' }}
            aria-hidden="true"
          />
          <Controller
            name="query"
            control={control}
            render={({ field }) => (
              <input
                id={searchInputId}
                type="search"
                placeholder="Search by role name, description, or UUID..."
                {...field}
                value={field.value ?? ''}
                onChange={(event) => {
                  field.onChange(event);
                  setPage(1);
                }}
                className="input-control w-full min-h-[44px] sm:h-10 pl-9 pr-3 rounded-xl text-[16px] sm:text-sm"
              />
            )}
          />
        </div>

        {(activeRoles.length > 0 || hasActiveFilters) ? (
          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
            {activeRoles.length > 0 ? (
              <div
                className="inline-flex items-center gap-2 min-h-[40px] sm:h-10 px-3.5 rounded-xl border text-xs tabular-nums whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-separator)',
                  color: 'var(--text-secondary)',
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--status-success)' }}
                  aria-hidden="true"
                />
                <span>
                  <strong
                    className="font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {filteredRoles.length}
                  </strong>
                  {' / '}
                  {activeRoles.length}{' '}
                  {activeRoles.length === 1 ? 'active role' : 'active roles'}
                </span>
              </div>
            ) : null}

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  reset({ query: '' });
                  setPage(1);
                }}
                className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
              >
                Clear
              </button>
            ) : null}
          </div>
        ) : null}
      </form>

      {rolesQuery.isLoading ? (
        <SkeletonTable rows={5} />
      ) : activeRoles.length === 0 ? (
        <EmptyState
          icon={Shield}
          title="No Active Roles Found"
          description="Create your first role to establish access policies across your services."
          actionLabel="Create Role"
          onAction={openCreateSheet}
        />
      ) : filteredRoles.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No Roles Match Your Search"
          description="Adjust your search keywords or clear the search filter."
          actionLabel="Reset Search"
          onAction={() => {
            reset({ query: '' });
            setPage(1);
          }}
        />
      ) : (
        <>
          {/* Desktop Table (4 Balanced Columns) */}
          <div
            className="hidden md:block rounded-2xl border overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr
                    className="border-b sticky top-0 z-10"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-separator)',
                    }}
                  >
                    <th
                      className="py-3 px-4 text-xs font-medium w-[26%] min-w-[200px]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Role
                    </th>
                    <th
                      className="py-3 px-4 text-xs font-medium w-[44%]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Description
                    </th>
                    <th
                      className="py-3 px-4 text-xs font-medium w-[116px] whitespace-nowrap"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Status
                    </th>
                    <th
                      className="py-3 px-4 text-xs font-medium text-right w-[236px] whitespace-nowrap"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody
                  className="divide-y"
                  style={{ borderColor: 'var(--border-separator)' }}
                >
                  {pagedRoles.map((role) => {
                    const desc = formatOptionalText(role.description);

                    return (
                      <tr key={role.id} className="table-row-hover row-contain">
                        <td className="py-3 px-4 align-middle">
                          <div className="min-w-0 max-w-[260px]">
                            <p
                              className="text-sm font-semibold leading-[1.4] truncate"
                              title={role.name}
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {role.name}
                            </p>
                            <div className="mt-1">
                              <CopyChip
                                value={role.id}
                                displayValue={shortUuid(role.id)}
                                label={`Copy UUID for ${role.name}`}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 align-middle">
                          <p
                            className="text-sm leading-normal line-clamp-2"
                            title={desc}
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {desc}
                          </p>
                        </td>
                        <td className="py-3 px-4 align-middle whitespace-nowrap">
                          <StatusBadge variant="success" dot>
                            Active
                          </StatusBadge>
                        </td>
                        <td className="py-3 px-4 text-right align-middle whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setInspectorState({ open: true, roleId: role.id })
                              }
                              className="pressable btn-ghost h-8 px-2.5 rounded-lg text-xs font-medium cursor-pointer"
                            >
                              Inspect
                            </button>
                            <Link
                              to="/access"
                              search={{
                                mode: 'roles',
                                roleId: role.id,
                                userId: '',
                              }}
                              className="pressable btn-secondary inline-flex items-center h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap"
                            >
                              Manage Access
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditSheet(role)}
                              title="Edit Role"
                              aria-label={`Edit ${role.name}`}
                              className="pressable btn-ghost flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer"
                            >
                              <Edit3
                                className="w-4 h-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => openCloneSheet(role)}
                              title="Clone Role"
                              aria-label={`Clone ${role.name}`}
                              className="pressable btn-ghost flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer"
                            >
                              <Copy
                                className="w-4 h-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDeleteModal(role)}
                              title="Delete Role"
                              aria-label={`Delete ${role.name}`}
                              className="pressable btn-danger flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer"
                            >
                              <Trash2
                                className="w-4 h-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {pagedRoles.map((role) => {
              const desc = formatOptionalText(role.description);

              return (
                <div
                  key={role.id}
                  className="rounded-2xl border p-4 space-y-3 row-contain"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-separator)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3
                        className="text-[15px] font-semibold leading-[1.4] truncate"
                        title={role.name}
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {role.name}
                      </h3>
                      <p
                        className="text-sm leading-normal mt-1 line-clamp-2"
                        title={desc}
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {desc}
                      </p>
                      <div className="mt-2">
                        <CopyChip
                          value={role.id}
                          displayValue={shortUuid(role.id)}
                          label={`Copy UUID for ${role.name}`}
                        />
                      </div>
                    </div>
                    <StatusBadge variant="success" dot>
                      Active
                    </StatusBadge>
                  </div>

                  <div className="pt-1 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setInspectorState({ open: true, roleId: role.id })
                        }
                        className="pressable btn-subtle min-h-[44px] px-3 rounded-xl text-sm font-medium cursor-pointer"
                      >
                        Inspect
                      </button>
                      <Link
                        to="/access"
                        search={{
                          mode: 'roles',
                          roleId: role.id,
                          userId: '',
                        }}
                        className="pressable btn-secondary inline-flex items-center justify-center min-h-[44px] px-3 rounded-xl text-sm font-semibold whitespace-nowrap"
                      >
                        Manage Access
                      </Link>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => openEditSheet(role)}
                        aria-label={`Edit ${role.name}`}
                        className="pressable btn-subtle min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs font-medium cursor-pointer"
                      >
                        <Edit3
                          className="w-4 h-4 shrink-0"
                          strokeWidth={ICON_STROKE}
                          aria-hidden="true"
                        />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openCloneSheet(role)}
                        aria-label={`Clone ${role.name}`}
                        className="pressable btn-subtle min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs font-medium cursor-pointer"
                      >
                        <Copy
                          className="w-4 h-4 shrink-0"
                          strokeWidth={ICON_STROKE}
                          aria-hidden="true"
                        />
                        <span>Clone</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(role)}
                        aria-label={`Delete ${role.name}`}
                        className="pressable btn-danger min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs font-medium cursor-pointer"
                      >
                        <Trash2
                          className="w-4 h-4 shrink-0"
                          strokeWidth={ICON_STROKE}
                          aria-hidden="true"
                        />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <PaginationBar
            totalItems={filteredRoles.length}
            page={currentPage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
            itemLabel="roles"
          />
        </>
      )}

      <RoleFormSheet
        open={formState.open}
        mode={formState.mode}
        role={formRole}
        formNonce={formState.nonce}
        activeRoles={activeRoles}
        onClose={closeFormSheet}
      />

      <RoleInspectorSheet
        open={Boolean(inspectorState.open && inspectedRole)}
        role={inspectedRole}
        serviceById={serviceById}
        onClose={() => setInspectorState((prev) => ({ ...prev, open: false }))}
        onEdit={(role) => {
          setInspectorState((prev) => ({ ...prev, open: false }));
          openEditSheet(role);
        }}
        onClone={(role) => {
          setInspectorState((prev) => ({ ...prev, open: false }));
          openCloneSheet(role);
        }}
        onDelete={(role) => {
          setInspectorState((prev) => ({ ...prev, open: false }));
          openDeleteModal(role);
        }}
      />

      <ConfirmActionModal
        key={`del-${deleteState.nonce}`}
        open={Boolean(deleteState.open && deleteTarget)}
        onClose={closeDeleteModal}
        onConfirm={handleConfirmDelete}
        isPending={deleteRoleMutation.isPending}
        title={
          deleteTarget ? `Delete Role "${deleteTarget.name}"?` : 'Delete Role'
        }
        description="Are you sure you want to delete this role?"
        consequences={[
          'Users assigned to this role must be removed in Users & Access before deleting.',
          'All permission assignments linked to this role will be detached upon deletion.',
        ]}
        cancelLabel="Keep Role"
        confirmLabel="Delete Role"
        destructive
        typeToConfirm={deleteTarget?.name || ''}
        errorMessage={deleteError}
      />
    </div>
  );
};

export default RolesPage;
