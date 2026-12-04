import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';
import { Check, Copy, KeyRound, Lock, RefreshCw, Search } from 'lucide-react';
import { toast } from 'react-toastify';
import { CopyChip } from '../../components/ui/CopyChip';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { PaginationBar } from '../../components/ui/PaginationBar';
import { ResponsiveModal } from '../../components/ui/ResponsiveModal';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { SelectControl } from '../../components/ui/SelectControl';
import { SkeletonTable } from '../../components/ui/SkeletonTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuthStore } from '../../store/useAuthStore';
import {
  ICON_STROKE,
  copyToClipboard,
  formatOptionalText,
  shortUuid,
} from '../../utils/rbacHelpers';
import { createPreviewUserPermissionsProvider } from '../../utils/userPreviewData';

const DEFAULT_FILTERS = {
  query: '',
  serviceId: 'all',
  statusFilter: 'all',
};

const UserPanelPage = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const previewProfile = useAuthStore((state) => state.previewProfile) || 'readonly';
  const setUserPreview = useAuthStore((state) => state.setUserPreview);
  const logout = useAuthStore((state) => state.logout);

  const [inspectorState, setInspectorState] = useState({
    open: false,
    permId: null,
  });
  const [copiedKeyId, setCopiedKeyId] = useState(null);
  const [copiedJsonId, setCopiedJsonId] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    if (!copiedKeyId) return undefined;
    const timer = window.setTimeout(() => setCopiedKeyId(null), 1600);
    return () => window.clearTimeout(timer);
  }, [copiedKeyId]);

  useEffect(() => {
    if (!copiedJsonId) return undefined;
    const timer = window.setTimeout(() => setCopiedJsonId(null), 1600);
    return () => window.clearTimeout(timer);
  }, [copiedJsonId]);

  const permissionsProvider = useMemo(
    () => createPreviewUserPermissionsProvider(previewProfile),
    [previewProfile],
  );

  const snapshot = useMemo(
    () => permissionsProvider.getSnapshot(),
    [permissionsProvider],
  );

  const availablePermissions = snapshot.permissions;
  const availableServices = snapshot.services;
  const hasServices =
    permissionsProvider.canListServices && availableServices.length > 0;

  const serviceById = useMemo(() => {
    const map = {};
    for (const svc of availableServices) {
      if (svc?.id) map[svc.id] = svc;
    }
    return map;
  }, [availableServices]);

  const { register, control, reset, setValue } = useForm({
    defaultValues: DEFAULT_FILTERS,
    mode: 'onTouched',
  });

  const watched = useWatch({ control });
  const queryText = (watched?.query || '').trim().toLowerCase();
  const serviceFilter = watched?.serviceId || 'all';
  const statusFilter = watched?.statusFilter || 'all';

  const searchAndServicePermissions = useMemo(() => {
    return availablePermissions.filter((p) => {
      const svc = serviceById[p.service_id];
      const matchesService =
        !hasServices ||
        serviceFilter === 'all' ||
        p.service_id === serviceFilter;
      if (!matchesService) return false;
      if (!queryText) return true;
      return (
        (p.name || '').toLowerCase().includes(queryText) ||
        (p.description || '').toLowerCase().includes(queryText) ||
        (p.id || '').toLowerCase().includes(queryText) ||
        (hasServices &&
          ((svc?.name || '').toLowerCase().includes(queryText) ||
            (svc?.identifier || '').toLowerCase().includes(queryText)))
      );
    });
  }, [
    availablePermissions,
    serviceById,
    hasServices,
    serviceFilter,
    queryText,
  ]);

  const activeCount = useMemo(
    () =>
      searchAndServicePermissions.filter((p) => p.is_active !== false).length,
    [searchAndServicePermissions],
  );
  const inactiveCount = searchAndServicePermissions.length - activeCount;

  const filteredPermissions = useMemo(() => {
    return searchAndServicePermissions.filter((p) => {
      if (statusFilter === 'active') return p.is_active !== false;
      if (statusFilter === 'inactive') return p.is_active === false;
      return true;
    });
  }, [searchAndServicePermissions, statusFilter]);

  const hasFilters =
    queryText.length > 0 ||
    statusFilter !== 'all' ||
    (hasServices && serviceFilter !== 'all');

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPermissions.length / pageSize),
  );
  const currentPage = Math.min(page, totalPages);
  const pagedPermissions = filteredPermissions.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const inspectedPerm = inspectorState.permId
    ? availablePermissions.find((p) => p.id === inspectorState.permId) || null
    : null;

  const handleCopyKey = async (perm, e) => {
    if (e) e.stopPropagation();
    const ok = await copyToClipboard(perm.name);
    if (ok) {
      setCopiedKeyId(perm.id);
      toast.success(`Copied ${perm.name}`);
    } else {
      toast.error('Clipboard access failed. Please copy manually.');
    }
  };

  const handleCopyJson = async (perm) => {
    const ok = await copyToClipboard(JSON.stringify(perm.metadata_json, null, 2));
    if (ok) {
      setCopiedJsonId(perm.id);
      toast.success('Copied metadata JSON');
    } else {
      toast.error('Clipboard access failed. Please copy manually.');
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.setTimeout(() => {
      setIsRefreshing(false);
      toast.success('Permissions refreshed (Testing Preview)');
    }, 300);
  };

  const handleSignOut = () => {
    logout();
    navigate({ to: '/' });
  };

  return (
    <div className="space-y-5">
      {/* Offline Testing Mode Bar */}
      <div
        className="rounded-2xl border p-3 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
        }}
      >
        <div className="flex items-center gap-2 flex-wrap">
          <StatusBadge variant="accent">Testing Mode</StatusBadge>
        </div>
        <SegmentedControl
          ariaLabel="User panel preview profile"
          value={previewProfile}
          onChange={(nextProfile) => {
            setInspectorState({ open: false, permId: null });
            setPage(1);
            reset(DEFAULT_FILTERS);
            setUserPreview(nextProfile);
          }}
          options={[
            { label: 'Read-Only User', value: 'readonly' },
            { label: 'Basic User', value: 'basic' },
          ]}
        />
      </div>

      {!permissionsProvider.canListPermissions ? (
        /* Graceful Basic User State */
        <div
          key="basic-profile"
          className="max-w-[520px] mx-auto py-8 sm:py-12 animate-view"
        >
          <div
            className="rounded-2xl border p-6 sm:p-8 space-y-6"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="space-y-3">
              <StatusBadge variant="success" dot>
                Signed In
              </StatusBadge>
              <h1
                className="text-2xl font-semibold leading-[1.25] tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                Account Verified
              </h1>
              <p
                className="text-sm leading-normal"
                style={{ color: 'var(--text-secondary)' }}
              >
                You are signed in to the Access Control Console. Your account
                does not currently include permission catalog viewing access.
              </p>
            </div>

            <div
              className="rounded-xl p-4 space-y-3"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
            >
              {user?.name ? (
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span style={{ color: 'var(--text-tertiary)' }}>Name</span>
                  <span className="font-medium truncate" title={user.name}>
                    {user.name}
                  </span>
                </div>
              ) : null}
              {user?.email ? (
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span style={{ color: 'var(--text-tertiary)' }}>Email</span>
                  <span className="font-medium truncate" title={user.email}>
                    {user.email}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-4 text-sm">
                <span style={{ color: 'var(--text-tertiary)' }}>
                  Account ID
                </span>
                {user?.id ? (
                  <CopyChip
                    value={user.id}
                    displayValue={shortUuid(user.id)}
                    label="Copy account UUID"
                  />
                ) : (
                  <span
                    className="font-mono-code text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Token Session
                  </span>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSignOut}
                className="pressable btn-primary inline-flex items-center justify-center w-full sm:w-auto min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Read-Only User Permissions View */
        <div key="readonly-profile" className="space-y-5 animate-view">
          <PageHeader
            title="My Permissions"
            badge={
              <StatusBadge variant="neutral" icon={Lock}>
                Read-Only
              </StatusBadge>
            }
            action={
              <button
                type="button"
                disabled={isRefreshing}
                onClick={handleRefresh}
                className="pressable btn-secondary inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
                  strokeWidth={ICON_STROKE}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            }
          />

          <form
            onSubmit={(e) => e.preventDefault()}
            noValidate
            className="rounded-2xl border p-2.5 sm:p-3 flex flex-col lg:flex-row lg:flex-wrap lg:items-center gap-2.5 sm:gap-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
            }}
          >
            <div className="relative flex-1 min-w-[220px]">
              <label htmlFor="user-perm-search" className="sr-only">
                Search Permissions
              </label>
              <Search
                className="w-4 h-4 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={ICON_STROKE}
                style={{ color: 'var(--text-tertiary)' }}
                aria-hidden="true"
              />
              <input
                id="user-perm-search"
                type="search"
                placeholder="Search by permission key, description, or UUID..."
                {...register('query', { onChange: () => setPage(1) })}
                className="input-control w-full min-h-[44px] sm:h-10 pl-9 pr-3 rounded-xl text-[16px] sm:text-sm"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
              {hasServices ? (
                <div className="sm:w-[200px] shrink-0">
                  <label htmlFor="user-perm-service" className="sr-only">
                    Service
                  </label>
                  <SelectControl
                    id="user-perm-service"
                    {...register('serviceId', { onChange: () => setPage(1) })}
                  >
                    <option value="all">All Services</option>
                    {availableServices.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </SelectControl>
                </div>
              ) : null}

              <SegmentedControl
                ariaLabel="Filter permissions by status"
                value={statusFilter}
                onChange={(nextStatus) => {
                  setValue('statusFilter', nextStatus, { shouldDirty: true });
                  setPage(1);
                }}
                options={[
                  {
                    label: 'All',
                    value: 'all',
                    count: searchAndServicePermissions.length,
                  },
                  {
                    label: 'Active',
                    value: 'active',
                    count: activeCount,
                  },
                  {
                    label: 'Inactive',
                    value: 'inactive',
                    count: inactiveCount,
                  },
                ]}
              />

              {hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    reset(DEFAULT_FILTERS);
                    setPage(1);
                  }}
                  className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </form>

          {isRefreshing ? (
            <SkeletonTable rows={6} />
          ) : availablePermissions.length === 0 ? (
            <EmptyState
              icon={KeyRound}
              title="No permissions available"
              description="No permissions are currently listed for your account."
            />
          ) : filteredPermissions.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No permissions match your filters"
              description="Adjust your search query or clear the active filters to view available permissions."
              actionLabel="Clear Filters"
              onAction={() => {
                reset(DEFAULT_FILTERS);
                setPage(1);
              }}
            />
          ) : (
            <>
              <div
                className="hidden md:block rounded-2xl border overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-separator)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="overflow-x-auto">
                  <table className="w-full table-fixed border-collapse text-left">
                    <colgroup>
                      <col className={hasServices ? 'w-[46%]' : 'w-[68%]'} />
                      {hasServices ? <col className="w-[22%]" /> : null}
                      <col className="w-[112px]" />
                      <col className="w-[204px]" />
                    </colgroup>
                    <thead>
                      <tr
                        className="border-b sticky top-0 z-10"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-separator)',
                        }}
                      >
                        <th
                          className="py-3 px-4 text-xs font-medium"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Permission Key &amp; Description
                        </th>
                        {hasServices ? (
                          <th
                            className="py-3 px-4 text-xs font-medium"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            Service
                          </th>
                        ) : null}
                        <th
                          className="py-3 px-4 text-xs font-medium"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Status
                        </th>
                        <th
                          className="py-3 px-4 text-xs font-medium text-right"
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
                      {pagedPermissions.map((perm) => {
                        const svc = serviceById[perm.service_id];
                        const desc = formatOptionalText(perm.description);

                        return (
                          <tr key={perm.id} className="table-row-hover row-contain">
                            <td className="py-3 px-4 align-middle">
                              <div className="min-w-0">
                                <span
                                  className="text-sm font-semibold font-mono-code wrap-anywhere"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {perm.name}
                                </span>
                                <p
                                  className="text-xs leading-normal mt-0.5 line-clamp-2"
                                  title={desc}
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {desc}
                                </p>
                              </div>
                            </td>
                            {hasServices ? (
                              <td className="py-3 px-4 align-middle">
                                <p
                                  className="text-sm font-medium truncate"
                                  title={svc?.name || perm.service_id}
                                >
                                  {svc?.name || shortUuid(perm.service_id)}
                                </p>
                                {svc?.identifier ? (
                                  <p
                                    className="text-xs font-mono-code truncate mt-0.5"
                                    style={{ color: 'var(--text-tertiary)' }}
                                  >
                                    {svc.identifier}
                                  </p>
                                ) : null}
                              </td>
                            ) : null}
                            <td className="py-3 px-4 align-middle whitespace-nowrap">
                              <StatusBadge
                                variant={
                                  perm.is_active !== false ? 'success' : 'danger'
                                }
                                dot
                              >
                                {perm.is_active !== false ? 'Active' : 'Inactive'}
                              </StatusBadge>
                            </td>
                            <td className="py-3 px-4 text-right align-middle whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => handleCopyKey(perm, e)}
                                  className="pressable btn-subtle inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer"
                                >
                                  {copiedKeyId === perm.id ? (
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
                                  <span>
                                    {copiedKeyId === perm.id
                                      ? 'Copied'
                                      : 'Copy Key'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInspectorState({
                                      open: true,
                                      permId: perm.id,
                                    })
                                  }
                                  className="pressable btn-secondary h-8 px-3 rounded-lg text-xs font-medium cursor-pointer"
                                >
                                  Details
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

              <div className="md:hidden space-y-4">
                {pagedPermissions.map((perm) => {
                  const svc = serviceById[perm.service_id];
                  const desc = formatOptionalText(perm.description);

                  return (
                    <div
                      key={perm.id}
                      className="rounded-2xl border p-4 space-y-3 row-contain"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-separator)',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p
                            className="text-sm font-semibold font-mono-code wrap-anywhere"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {perm.name}
                          </p>
                          <p
                            className="text-sm leading-normal mt-1 line-clamp-2"
                            title={desc}
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {desc}
                          </p>
                        </div>
                        <StatusBadge
                          variant={perm.is_active !== false ? 'success' : 'danger'}
                          dot
                        >
                          {perm.is_active !== false ? 'Active' : 'Inactive'}
                        </StatusBadge>
                      </div>

                      {hasServices && svc ? (
                        <p
                          className="text-xs truncate"
                          style={{ color: 'var(--text-tertiary)' }}
                        >
                          {svc.name}{' '}
                          <span className="font-mono-code">
                            ({svc.identifier})
                          </span>
                        </p>
                      ) : null}

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={(e) => handleCopyKey(perm, e)}
                          className="pressable btn-subtle flex-1 min-h-[44px] px-3 rounded-xl text-sm font-medium cursor-pointer"
                        >
                          {copiedKeyId === perm.id ? 'Copied' : 'Copy Key'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setInspectorState({
                              open: true,
                              permId: perm.id,
                            })
                          }
                          className="pressable btn-secondary flex-1 min-h-[44px] px-3 rounded-xl text-sm font-semibold cursor-pointer"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <PaginationBar
                totalItems={filteredPermissions.length}
                page={currentPage}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(nextSize) => {
                  setPageSize(nextSize);
                  setPage(1);
                }}
                itemLabel="permissions"
              />
            </>
          )}

          {/* Read-Only Permission Details Sheet (Zero Admin Actions) */}
          <ResponsiveModal
            open={Boolean(inspectorState.open && inspectedPerm)}
            onClose={() =>
              setInspectorState((prev) => ({ ...prev, open: false }))
            }
            title="Permission Details"
            icon={KeyRound}
            maxWidth="560px"
            footer={
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setInspectorState((prev) => ({ ...prev, open: false }))
                  }
                  className="pressable btn-primary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            }
          >
            {inspectedPerm ? (
              <div className="space-y-5">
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
                        {inspectedPerm.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleCopyKey(inspectedPerm, e)}
                      className="pressable btn-secondary inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                    >
                      {copiedKeyId === inspectedPerm.id ? (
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
                      <span>
                        {copiedKeyId === inspectedPerm.id
                          ? 'Copied'
                          : 'Copy Key'}
                      </span>
                    </button>
                  </div>

                  <div>
                    <StatusBadge
                      variant={
                        inspectedPerm.is_active !== false ? 'success' : 'danger'
                      }
                      dot
                    >
                      {inspectedPerm.is_active !== false ? 'Active' : 'Inactive'}
                    </StatusBadge>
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
                        {formatOptionalText(inspectedPerm.description)}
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
                            value={inspectedPerm.id}
                            displayValue={shortUuid(inspectedPerm.id)}
                            label="Copy permission UUID"
                          />
                        </div>
                      </div>

                      <div className="min-w-0">
                        <p
                          className="text-xs font-medium"
                          style={{ color: 'var(--text-tertiary)' }}
                        >
                          Service
                        </p>
                        <div className="mt-1 space-y-1">
                          {hasServices && serviceById[inspectedPerm.service_id] ? (
                            <p
                              className="text-sm font-semibold truncate"
                              title={serviceById[inspectedPerm.service_id].name}
                            >
                              {serviceById[inspectedPerm.service_id].name}{' '}
                              <span
                                className="text-xs font-mono-code font-normal"
                                style={{ color: 'var(--text-tertiary)' }}
                              >
                                (
                                {
                                  serviceById[inspectedPerm.service_id]
                                    .identifier
                                }
                                )
                              </span>
                            </p>
                          ) : null}
                          <CopyChip
                            value={inspectedPerm.service_id}
                            displayValue={shortUuid(inspectedPerm.service_id)}
                            label="Copy service UUID"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {inspectedPerm.metadata_json !== null &&
                  inspectedPerm.metadata_json !== undefined ? (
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
                        onClick={() => handleCopyJson(inspectedPerm)}
                        className="pressable btn-subtle inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                      >
                        {copiedJsonId === inspectedPerm.id ? (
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
                        <span>
                          {copiedJsonId === inspectedPerm.id
                            ? 'Copied'
                            : 'Copy JSON'}
                        </span>
                      </button>
                    </div>
                    <pre
                      className="p-4 text-xs font-mono-code overflow-x-auto"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {JSON.stringify(inspectedPerm.metadata_json, null, 2)}
                    </pre>
                  </div>
                ) : null}
              </div>
            ) : null}
          </ResponsiveModal>
        </div>
      )}
    </div>
  );
};

export default UserPanelPage;
