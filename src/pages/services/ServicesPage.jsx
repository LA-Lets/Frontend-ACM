import { useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  Edit3,
  Plus,
  PowerOff,
  RefreshCw,
  Search,
  Server,
} from 'lucide-react';
import {
  useServicesQuery,
  useSetServiceActiveMutation,
  useSynchronizeServiceMutation,
} from '../../app/query/useServicesQueries';
import { ServiceFormSheet } from '../../components/services/ServiceFormSheet';
import { ServiceInspectorSheet } from '../../components/services/ServiceInspectorSheet';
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

export const ServicesPage = () => {
  const searchInputId = useId();

  const [formState, setFormState] = useState({
    open: false,
    mode: 'create',
    serviceId: null,
    nonce: 0,
  });
  const [inspectorState, setInspectorState] = useState({
    open: false,
    serviceId: null,
    nonce: 0,
    syncSummary: null,
  });
  const [deactivateState, setDeactivateState] = useState({
    open: false,
    serviceId: null,
    nonce: 0,
  });
  const [deactivateError, setDeactivateError] = useState('');
  const [syncingServiceId, setSyncingServiceId] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const servicesQuery = useServicesQuery();
  const syncMutation = useSynchronizeServiceMutation();
  const setActiveMutation = useSetServiceActiveMutation();

  const activeServices = Array.isArray(servicesQuery.data)
    ? servicesQuery.data.filter(
        (s) => s.is_active !== false && s.deleted_at === null,
      )
    : [];

  const { control, reset } = useForm({
    defaultValues: { query: '' },
    mode: 'onTouched',
  });

  const watchedQuery = useWatch({ control, name: 'query' }) ?? '';
  const normalizedQuery = watchedQuery.trim().toLowerCase();

  const filteredServices = activeServices.filter(
    (service) =>
      !normalizedQuery ||
      service.name?.toLowerCase().includes(normalizedQuery) ||
      service.identifier?.toLowerCase().includes(normalizedQuery) ||
      service.description?.toLowerCase().includes(normalizedQuery) ||
      service.permission_config_path?.toLowerCase().includes(normalizedQuery) ||
      service.id?.toLowerCase().includes(normalizedQuery),
  );

  const totalPages = Math.max(1, Math.ceil(filteredServices.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedServices = filteredServices.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const formService = formState.serviceId
    ? activeServices.find((item) => item.id === formState.serviceId) ?? null
    : null;

  const inspectedService = inspectorState.serviceId
    ? activeServices.find((item) => item.id === inspectorState.serviceId) ??
      null
    : null;

  const deactivateTarget = deactivateState.serviceId
    ? activeServices.find((item) => item.id === deactivateState.serviceId) ??
      null
    : null;

  const hasActiveFilters = watchedQuery.trim().length > 0;

  const openCreateSheet = () => {
    setFormState((prev) => ({
      open: true,
      mode: 'create',
      serviceId: null,
      nonce: prev.nonce + 1,
    }));
  };

  const openEditSheet = (service) => {
    setFormState((prev) => ({
      open: true,
      mode: 'edit',
      serviceId: service.id,
      nonce: prev.nonce + 1,
    }));
  };

  const closeFormSheet = () => {
    setFormState((prev) => ({ ...prev, open: false }));
  };

  const openInspector = (service, syncSummary = null) => {
    setInspectorState((prev) => ({
      open: true,
      serviceId: service.id,
      nonce: prev.nonce + 1,
      syncSummary,
    }));
  };

  const openDeactivateModal = (service) => {
    setDeactivateError('');
    setDeactivateState((prev) => ({
      open: true,
      serviceId: service.id,
      nonce: prev.nonce + 1,
    }));
  };

  const closeDeactivateModal = () => {
    setDeactivateError('');
    setDeactivateState((prev) => ({ ...prev, open: false }));
  };

  const handleRowSynchronize = async (service) => {
    if (!service?.id || syncingServiceId) return;
    setSyncingServiceId(service.id);
    try {
      const data = await syncMutation.mutateAsync(service.id);
      const list = Array.isArray(data) ? data : [];
      const activeCount = list.filter((p) => p?.is_active !== false).length;
      openInspector(service, {
        total: list.length,
        active: activeCount,
        inactive: list.length - activeCount,
      });
    } catch {
      // Toast already handled by axiosClient response interceptor
    } finally {
      setSyncingServiceId(null);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget?.id) return;
    setDeactivateError('');
    try {
      await setActiveMutation.mutateAsync({
        serviceId: deactivateTarget.id,
        active: false,
      });
      if (inspectorState.serviceId === deactivateTarget.id) {
        setInspectorState((prev) => ({ ...prev, open: false, serviceId: null }));
      }
      setDeactivateState((prev) => ({
        ...prev,
        open: false,
        serviceId: null,
      }));
    } catch (err) {
      setDeactivateError(extractErrorMessage(err));
    }
  };

  if (servicesQuery.isError) {
    const status = servicesQuery.error?.status;
    return (
      <div className="space-y-6">
        <PageHeader title="Services & Synchronization" />
        <RestrictedAccessState
          status={status || 500}
          title={status === 403 ? undefined : 'Unable to Load Services'}
          message={
            status === 403 ? undefined : extractErrorMessage(servicesQuery.error)
          }
          requiredPermission={
            status === 403 ? ACM_PERMISSIONS.SERVICE_LIST : undefined
          }
          onRetry={() => servicesQuery.refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Services & Synchronization"
        action={
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              disabled={servicesQuery.isFetching}
              onClick={() => servicesQuery.refetch()}
              className="pressable btn-secondary inline-flex items-center justify-center gap-2 min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${servicesQuery.isFetching ? 'animate-spin' : ''}`}
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={openCreateSheet}
              className="pressable btn-primary inline-flex items-center justify-center gap-2 min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
            >
              <Plus
                className="w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
              <span>Register Service</span>
            </button>
          </div>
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
            Search services
          </label>
          <Search
            className="w-4 h-4 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={ICON_STROKE}
            style={{ color: 'var(--text-tertiary)' }}
            aria-hidden="true"
          />
          <Controller
            control={control}
            name="query"
            render={({ field }) => (
              <input
                {...field}
                id={searchInputId}
                type="search"
                onChange={(e) => {
                  field.onChange(e);
                  setPage(1);
                }}
                placeholder="Search by service name, identifier, config path, or UUID..."
                className="input-control w-full min-h-[44px] sm:h-10 pl-9 pr-3 rounded-xl text-[16px] sm:text-sm"
              />
            )}
          />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
          <StatusBadge variant="neutral">
            <span className="tabular-nums">
              {filteredServices.length}{' '}
              {filteredServices.length === 1 ? 'service' : 'services'}
            </span>
          </StatusBadge>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                reset({ query: '' });
                setPage(1);
              }}
              className="pressable btn-subtle min-h-[44px] sm:h-9 px-3 rounded-xl text-xs font-medium cursor-pointer shrink-0"
            >
              Clear
            </button>
          ) : null}
        </div>
      </form>

      {/* Main Content */}
      {servicesQuery.isLoading ? (
        <SkeletonTable rows={5} />
      ) : activeServices.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No active services registered"
          description="Register a service with its trusted Python permission file path, then run synchronization to populate permissions."
          action={
            <button
              type="button"
              onClick={openCreateSheet}
              className="pressable btn-primary inline-flex items-center gap-2 min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
            >
              <Plus
                className="w-4 h-4 shrink-0"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
              />
              <span>Register Service</span>
            </button>
          }
        />
      ) : filteredServices.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching services"
          description="No active services match your current search filter."
          action={
            <button
              type="button"
              onClick={() => {
                reset({ query: '' });
                setPage(1);
              }}
              className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
            >
              Clear Search
            </button>
          }
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div
            className="hidden md:block rounded-2xl border overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-xs font-semibold uppercase tracking-wider"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-separator)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <th className="py-3.5 px-4">Service</th>
                    <th className="py-3.5 px-4">Config Path</th>
                    <th className="py-3.5 px-4">UUID</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody
                  className="divide-y"
                  style={{ borderColor: 'var(--border-separator)' }}
                >
                  {pagedServices.map((service) => {
                    const desc = formatOptionalText(service.description);
                    const isRowSyncing = syncingServiceId === service.id;

                    return (
                      <tr
                        key={service.id}
                        onClick={() => openInspector(service)}
                        className="table-row-hover cursor-pointer row-contain"
                      >
                        <td className="py-3.5 px-4 align-top max-w-[280px]">
                          <p
                            className="text-sm font-semibold truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {service.name}
                          </p>
                          <p
                            className="text-xs font-mono-code truncate mt-0.5"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {service.identifier}
                          </p>
                          <p
                            className="text-xs truncate mt-1"
                            title={desc}
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            {desc}
                          </p>
                        </td>

                        <td
                          className="py-3.5 px-4 align-top max-w-[260px]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <CopyChip
                            value={service.permission_config_path || ''}
                            displayValue={
                              service.permission_config_path || '—'
                            }
                            toastMessage="Copied permission config path"
                            label={`Copy config path for ${service.name}`}
                          />
                        </td>

                        <td
                          className="py-3.5 px-4 align-top whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <CopyChip
                            value={service.id}
                            displayValue={shortUuid(service.id)}
                            label={`Copy UUID for ${service.name}`}
                          />
                        </td>

                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <StatusBadge variant="success" dot>
                            Active
                          </StatusBadge>
                        </td>

                        <td
                          className="py-3.5 px-4 align-top whitespace-nowrap text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={Boolean(syncingServiceId)}
                              onClick={() => handleRowSynchronize(service)}
                              title={`Synchronize ${service.name} permissions`}
                              className="pressable btn-primary inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 shrink-0 ${isRowSyncing ? 'animate-spin' : ''}`}
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                              />
                              <span>{isRowSyncing ? 'Syncing…' : 'Sync'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditSheet(service)}
                              aria-label={`Edit ${service.name}`}
                              title="Edit Service"
                              className="pressable btn-subtle inline-flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer"
                            >
                              <Edit3
                                className="w-4 h-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => openDeactivateModal(service)}
                              aria-label={`Deactivate ${service.name}`}
                              title="Deactivate Service"
                              className="pressable btn-subtle inline-flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer"
                              style={{ color: 'var(--status-danger)' }}
                            >
                              <PowerOff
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

            <PaginationBar
              page={currentPage}
              pageSize={pageSize}
              totalItems={filteredServices.length}
              onPageChange={setPage}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(1);
              }}
            />
          </div>

          {/* Mobile Inset Grouped Cards View */}
          <div className="md:hidden space-y-3">
            {pagedServices.map((service) => {
              const desc = formatOptionalText(service.description);
              const isRowSyncing = syncingServiceId === service.id;

              return (
                <div
                  key={service.id}
                  onClick={() => openInspector(service)}
                  className="rounded-2xl border p-4 space-y-3 cursor-pointer row-contain"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-separator)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className="text-base font-semibold truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {service.name}
                      </p>
                      <p
                        className="text-xs font-mono-code truncate mt-0.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {service.identifier}
                      </p>
                    </div>
                    <StatusBadge variant="success" dot>
                      Active
                    </StatusBadge>
                  </div>

                  <p
                    className="text-sm leading-normal line-clamp-2"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {desc}
                  </p>

                  <div
                    className="flex flex-wrap items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <CopyChip
                      value={service.permission_config_path || ''}
                      displayValue={service.permission_config_path || '—'}
                      toastMessage="Copied permission config path"
                      label={`Copy config path for ${service.name}`}
                    />
                    <CopyChip
                      value={service.id}
                      displayValue={shortUuid(service.id)}
                      label={`Copy UUID for ${service.name}`}
                    />
                  </div>

                  <div
                    className="flex items-center gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={Boolean(syncingServiceId)}
                      onClick={() => handleRowSynchronize(service)}
                      className="pressable btn-primary flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-4 h-4 shrink-0 ${isRowSyncing ? 'animate-spin' : ''}`}
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                      />
                      <span>{isRowSyncing ? 'Syncing…' : 'Sync'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditSheet(service)}
                      aria-label={`Edit ${service.name}`}
                      className="pressable btn-secondary min-w-[44px] min-h-[44px] px-3 rounded-xl inline-flex items-center justify-center cursor-pointer"
                    >
                      <Edit3
                        className="w-4 h-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => openDeactivateModal(service)}
                      aria-label={`Deactivate ${service.name}`}
                      className="pressable btn-danger min-w-[44px] min-h-[44px] px-3 rounded-xl inline-flex items-center justify-center cursor-pointer"
                    >
                      <PowerOff
                        className="w-4 h-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              );
            })}

            <PaginationBar
              page={currentPage}
              pageSize={pageSize}
              totalItems={filteredServices.length}
              onPageChange={setPage}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(1);
              }}
            />
          </div>
        </>
      )}

      <ServiceFormSheet
        open={formState.open}
        mode={formState.mode}
        service={formService}
        formNonce={formState.nonce}
        onClose={closeFormSheet}
      />

      <ServiceInspectorSheet
        open={Boolean(inspectorState.open && inspectedService)}
        onClose={() =>
          setInspectorState((prev) => ({ ...prev, open: false }))
        }
        service={inspectedService}
        inspectorNonce={inspectorState.nonce}
        initialSyncSummary={inspectorState.syncSummary}
        onEdit={(svc) => {
          setInspectorState((prev) => ({ ...prev, open: false }));
          openEditSheet(svc);
        }}
        onDeactivate={(svc) => openDeactivateModal(svc)}
      />

      <ConfirmActionModal
        key={`deactivate-${deactivateTarget?.id ?? 'none'}-${deactivateState.nonce}`}
        open={Boolean(deactivateState.open && deactivateTarget)}
        onClose={closeDeactivateModal}
        onConfirm={handleConfirmDeactivate}
        isPending={setActiveMutation.isPending}
        destructive
        title={`Deactivate "${deactivateTarget?.name || 'Service'}"?`}
        description="Deactivating a service immediately halts authorization for every permission it owns."
        consequences={[
          'All permissions belonging to this service immediately stop authorizing requests.',
          'Existing role-permission assignments are preserved and are not deleted.',
          'Inactive services drop from the active services list and can be reactivated later via Register Service using the same identifier.',
        ]}
        typeToConfirm={deactivateTarget?.identifier || ''}
        confirmLabel="Deactivate Service"
        errorMessage={deactivateError}
      />
    </div>
  );
};

export default ServicesPage;
