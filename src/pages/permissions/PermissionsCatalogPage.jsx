import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  Check,
  ChevronDown,
  Copy,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { usePermissionsQuery } from '../../app/query/usePermissionsQueries';
import { useServicesQuery } from '../../app/query/useServicesQueries';
import { PermissionInspectorSheet } from '../../components/permissions/PermissionInspectorSheet';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { PaginationBar } from '../../components/ui/PaginationBar';
import { RestrictedAccessState } from '../../components/ui/RestrictedAccessState';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { SelectControl } from '../../components/ui/SelectControl';
import { SkeletonTable } from '../../components/ui/SkeletonTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  ACM_PERMISSIONS,
  ICON_STROKE,
  copyToClipboard,
  extractErrorMessage,
  formatOptionalText,
  groupPermissionsByService,
  shortUuid,
} from '../../utils/rbacHelpers';

const DEFAULT_FILTERS = {
  query: '',
  serviceId: 'all',
  statusFilter: 'all',
};

const PermissionsCatalogPage = () => {
  const [inspectorState, setInspectorState] = useState({
    open: false,
    permissionId: null,
  });
  const [copiedPermissionId, setCopiedPermissionId] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [mobileAccordionOverrides, setMobileAccordionOverrides] = useState({});

  useEffect(() => {
    if (!copiedPermissionId) return undefined;
    const timer = window.setTimeout(() => {
      setCopiedPermissionId(null);
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [copiedPermissionId]);

  const permissionsQuery = usePermissionsQuery();
  const servicesQuery = useServicesQuery({ skipErrorToast: true });

  const permissions = Array.isArray(permissionsQuery.data)
    ? permissionsQuery.data
    : [];
  const services = Array.isArray(servicesQuery.data) ? servicesQuery.data : [];
  const isServicesRestricted = servicesQuery.error?.status === 403;

  const serviceById = {};
  for (const service of services) {
    if (service?.id) serviceById[service.id] = service;
  }

  const { control, reset, setValue } = useForm({
    defaultValues: DEFAULT_FILTERS,
    mode: 'onTouched',
  });

  const watched = useWatch({ control });
  const queryText = (watched?.query || '').trim().toLowerCase();
  const serviceFilter = watched?.serviceId || 'all';
  const statusFilter = watched?.statusFilter || 'all';

  const searchAndServicePermissions = permissions.filter((p) => {
    if (serviceFilter !== 'all' && p.service_id !== serviceFilter) {
      return false;
    }
    if (!queryText) return true;
    const svc = serviceById[p.service_id];
    return (
      (p.name || '').toLowerCase().includes(queryText) ||
      (p.description || '').toLowerCase().includes(queryText) ||
      (p.id || '').toLowerCase().includes(queryText) ||
      (svc?.name || '').toLowerCase().includes(queryText) ||
      (svc?.identifier || '').toLowerCase().includes(queryText)
    );
  });

  const activeCount = searchAndServicePermissions.filter(
    (p) => p.is_active !== false,
  ).length;
  const inactiveCount = searchAndServicePermissions.length - activeCount;

  const serviceOptions = (() => {
    if (!isServicesRestricted && services.length > 0) {
      return [...services]
        .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
        .map((s) => ({
          value: s.id,
          label: s.name || s.identifier || shortUuid(s.id),
        }));
    }
    const seen = new Set();
    const list = [];
    for (const p of permissions) {
      if (p.service_id && !seen.has(p.service_id)) {
        seen.add(p.service_id);
        list.push({
          value: p.service_id,
          label: shortUuid(p.service_id),
        });
      }
    }
    return list;
  })();

  const filteredPermissions = searchAndServicePermissions.filter((p) => {
    if (statusFilter === 'active') return p.is_active !== false;
    if (statusFilter === 'inactive') return p.is_active === false;
    return true;
  });

  const mobileGroups = groupPermissionsByService(filteredPermissions, services);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPermissions.length / pageSize),
  );
  const currentPage = Math.min(page, totalPages);
  const pagedPermissions = filteredPermissions.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const inspectedPermission = inspectorState.permissionId
    ? permissions.find((p) => p.id === inspectorState.permissionId) || null
    : null;

  const hasFilters =
    queryText.length > 0 ||
    serviceFilter !== 'all' ||
    statusFilter !== 'all';

  const isMobileGroupOpen = (serviceId) => {
    if (
      Object.prototype.hasOwnProperty.call(mobileAccordionOverrides, serviceId)
    ) {
      return mobileAccordionOverrides[serviceId];
    }
    return hasFilters || mobileGroups.length <= 3;
  };

  const toggleMobileGroup = (serviceId) => {
    const currentlyOpen = isMobileGroupOpen(serviceId);
    setMobileAccordionOverrides((prev) => ({
      ...prev,
      [serviceId]: !currentlyOpen,
    }));
  };

  const handleCopyKey = async (perm, e) => {
    if (e) e.stopPropagation();
    const ok = await copyToClipboard(perm.name);
    if (ok) {
      setCopiedPermissionId(perm.id);
      toast.success(`Copied ${perm.name}`);
    } else {
      toast.error('Clipboard access failed. Please copy manually.');
    }
  };

  const handleRefresh = () => {
    permissionsQuery.refetch();
    servicesQuery.refetch();
  };

  if (permissionsQuery.error?.status === 403) {
    return (
      <RestrictedAccessState
        status={403}
        title="Permissions Catalog Restricted (403 Forbidden)"
        message="Your current session lacks permission to list synchronized permissions from the Access Control service."
        requiredPermission={ACM_PERMISSIONS.PERMISSION_LIST}
        onRetry={() => permissionsQuery.refetch()}
      />
    );
  }

  if (permissionsQuery.isError) {
    return (
      <RestrictedAccessState
        status={permissionsQuery.error?.status || 500}
        title="Unable to Load Permissions Catalog"
        message={extractErrorMessage(permissionsQuery.error)}
        onRetry={() => permissionsQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Available Permissions Catalog"
        badge={
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge variant="neutral" icon={Lock}>
              Read-Only
            </StatusBadge>
            {isServicesRestricted ? (
              <StatusBadge variant="warning">
                Service names restricted
              </StatusBadge>
            ) : null}
          </div>
        }
        action={
          <button
            type="button"
            disabled={permissionsQuery.isFetching}
            onClick={handleRefresh}
            className="pressable btn-secondary inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 shrink-0 ${permissionsQuery.isFetching ? 'animate-spin' : ''}`}
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Single-Row Unified Toolbar with Inline Count Pills */}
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
          <label htmlFor="cat-search" className="sr-only">
            Search Permissions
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
                id="cat-search"
                type="search"
                placeholder="Search key, description, or service…"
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

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
          <div className="sm:w-[200px] shrink-0">
            <label htmlFor="cat-service" className="sr-only">
              Service
            </label>
            <Controller
              name="serviceId"
              control={control}
              render={({ field }) => (
                <SelectControl
                  id="cat-service"
                  {...field}
                  value={field.value ?? 'all'}
                  onChange={(event) => {
                    field.onChange(event);
                    setPage(1);
                  }}
                >
                  <option value="all">All Services</option>
                  {serviceOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </SelectControl>
              )}
            />
          </div>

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
                count: permissionsQuery.isLoading
                  ? undefined
                  : searchAndServicePermissions.length,
              },
              {
                label: 'Active',
                value: 'active',
                count: permissionsQuery.isLoading ? undefined : activeCount,
              },
              {
                label: 'Inactive',
                value: 'inactive',
                count: permissionsQuery.isLoading ? undefined : inactiveCount,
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

      {permissionsQuery.isLoading ? (
        <SkeletonTable rows={6} />
      ) : permissions.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="No permissions synchronized yet"
          description="Permissions appear automatically once registered services synchronize their configuration files."
        />
      ) : filteredPermissions.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No permissions match your filters"
          description="Try adjusting your search text, service filter, or lifecycle criteria."
          actionLabel="Clear Filters"
          onAction={() => {
            reset(DEFAULT_FILTERS);
            setPage(1);
          }}
        />
      ) : (
        <>
          {/* Desktop Table */}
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
                  <col className="w-[22%]" />
                  <col className="w-[54%]" />
                  <col className="w-[116px]" />
                  <col className="w-[108px]" />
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
                      Service
                    </th>
                    <th
                      className="py-3 px-4 text-xs font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Canonical Key &amp; Description
                    </th>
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
                      Inspect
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
                          <p
                            className="text-sm font-medium truncate"
                            title={svc?.name || perm.service_id}
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {svc?.name || shortUuid(perm.service_id)}
                          </p>
                          <p
                            className="text-xs font-mono-code truncate mt-0.5"
                            title={svc?.identifier || perm.service_id}
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            {svc?.identifier || shortUuid(perm.service_id)}
                          </p>
                        </td>
                        <td className="py-3 px-4 align-middle">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className="text-sm font-semibold font-mono-code wrap-anywhere"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {perm.name}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleCopyKey(perm, e)}
                                className="pressable btn-subtle inline-flex items-center gap-1 h-6 px-2 rounded-md text-xs font-medium cursor-pointer shrink-0"
                              >
                                {copiedPermissionId === perm.id ? (
                                  <>
                                    <Check
                                      className="w-3 h-3 animate-pop"
                                      strokeWidth={ICON_STROKE}
                                      aria-hidden="true"
                                    />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy
                                      className="w-3 h-3"
                                      strokeWidth={ICON_STROKE}
                                      aria-hidden="true"
                                    />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <p
                              className="text-xs leading-normal mt-0.5 line-clamp-2"
                              title={desc}
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {desc}
                            </p>
                          </div>
                        </td>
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
                          <button
                            type="button"
                            onClick={() =>
                              setInspectorState({
                                open: true,
                                permissionId: perm.id,
                              })
                            }
                            className="pressable btn-secondary h-8 px-3 rounded-lg text-xs font-medium cursor-pointer"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="hidden md:block">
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
          </div>

          {/* Mobile Inset-Grouped Lists (Collapsible Accordions) */}
          <div className="md:hidden space-y-4">
            {mobileGroups.map(({ service, permissions: groupPerms }) => {
              const expanded = isMobileGroupOpen(service.id);
              return (
                <div
                  key={service.id}
                  className="rounded-2xl border overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-separator)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggleMobileGroup(service.id)}
                    aria-expanded={expanded}
                    className="w-full px-4 py-3 flex items-center justify-between gap-2 cursor-pointer text-left"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderBottom: expanded
                        ? '1px solid var(--border-separator)'
                        : 'none',
                    }}
                  >
                    <div className="min-w-0">
                      <p
                        className="text-sm font-semibold truncate"
                        title={service.name}
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {service.name}
                      </p>
                      <p
                        className="text-xs font-mono-code truncate"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        {service.identifier}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge variant="neutral">
                        <span className="tabular-nums">{groupPerms.length}</span>
                      </StatusBadge>
                      <ChevronDown
                        data-open={expanded ? 'true' : 'false'}
                        className="accordion-chevron w-4 h-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        style={{ color: 'var(--text-tertiary)' }}
                        aria-hidden="true"
                      />
                    </div>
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
                        {groupPerms.map((perm) => {
                          const desc = formatOptionalText(perm.description);

                          return (
                            <div key={perm.id} className="p-4 space-y-3 row-contain">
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
                              <div className="flex flex-wrap gap-2">
                                <StatusBadge
                                  variant={
                                    perm.is_active !== false ? 'success' : 'danger'
                                  }
                                  dot
                                >
                                  {perm.is_active !== false ? 'Active' : 'Inactive'}
                                </StatusBadge>
                              </div>
                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={(e) => handleCopyKey(perm, e)}
                                  className="pressable btn-subtle flex-1 min-h-[44px] px-3 rounded-xl text-sm font-medium cursor-pointer"
                                >
                                  {copiedPermissionId === perm.id
                                    ? 'Copied'
                                    : 'Copy Key'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInspectorState({
                                      open: true,
                                      permissionId: perm.id,
                                    })
                                  }
                                  className="pressable btn-secondary flex-1 min-h-[44px] px-3 rounded-xl text-sm font-semibold cursor-pointer"
                                >
                                  Inspect
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <PermissionInspectorSheet
        open={Boolean(inspectorState.open && inspectedPermission)}
        onClose={() =>
          setInspectorState((prev) => ({ ...prev, open: false }))
        }
        permission={inspectedPermission}
        service={
          inspectedPermission
            ? serviceById[inspectedPermission.service_id] || null
            : null
        }
      />
    </div>
  );
};

export default PermissionsCatalogPage;
