import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  CheckCircle2,
  Edit3,
  KeyRound,
  PowerOff,
  RefreshCw,
  Search,
  Server,
} from 'lucide-react';
import {
  useServicePermissionsQuery,
  useSynchronizeServiceMutation,
} from '../../app/query/useServicesQueries';
import {
  ACM_PERMISSIONS,
  ICON_STROKE,
  extractErrorMessage,
  formatOptionalText,
  shortUuid,
} from '../../utils/rbacHelpers';
import { CopyChip } from '../ui/CopyChip';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { SegmentedControl } from '../ui/SegmentedControl';
import { StatusBadge } from '../ui/StatusBadge';

const LIST_SLICE_STEP = 25;

const ServiceInspectorBody = ({
  service,
  onEdit,
  onDeactivate,
  initialSyncSummary,
}) => {
  const searchInputId = useId();
  const [statusFilter, setStatusFilter] = useState('all');
  const [permLimit, setPermLimit] = useState(LIST_SLICE_STEP);
  const [syncResult, setSyncResult] = useState(initialSyncSummary || null);
  const [syncError, setSyncError] = useState('');

  const permsQuery = useServicePermissionsQuery(
    service?.id,
    statusFilter === 'active' ? { active: true } : {},
  );
  const syncMutation = useSynchronizeServiceMutation();

  const { register, control } = useForm({
    defaultValues: { permQuery: '' },
    mode: 'onTouched',
  });

  const permQuery = (useWatch({ control, name: 'permQuery' }) ?? '')
    .trim()
    .toLowerCase();

  const permissions = Array.isArray(permsQuery.data) ? permsQuery.data : [];
  const isPermsRestricted = permsQuery.error?.status === 403;

  const filteredPermissions = !permQuery
    ? permissions
    : permissions.filter(
        (p) =>
          p.name?.toLowerCase().includes(permQuery) ||
          p.description?.toLowerCase().includes(permQuery) ||
          p.id?.toLowerCase().includes(permQuery),
      );

  const visiblePermissions = filteredPermissions.slice(0, permLimit);
  const hasMorePerms = filteredPermissions.length > visiblePermissions.length;

  const handleSynchronize = async () => {
    if (!service?.id) return;
    setSyncError('');
    try {
      const data = await syncMutation.mutateAsync(service.id);
      const list = Array.isArray(data) ? data : [];
      const activeCount = list.filter((p) => p?.is_active !== false).length;
      setSyncResult({
        total: list.length,
        active: activeCount,
        inactive: list.length - activeCount,
      });
    } catch (err) {
      setSyncError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {/* Service Identity Card */}
      <div
        className="rounded-xl p-4 space-y-3"
        style={{ backgroundColor: 'var(--bg-elevated)' }}
      >
        <div className="flex items-start justify-between gap-3">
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
              identifier: {service.identifier}
            </p>
          </div>
          <StatusBadge
            variant={service.is_active !== false ? 'success' : 'danger'}
            dot
          >
            {service.is_active !== false ? 'Active' : 'Inactive'}
          </StatusBadge>
        </div>

        <p
          className="text-sm leading-normal"
          style={{ color: 'var(--text-secondary)' }}
        >
          {formatOptionalText(service.description, 'No description provided.')}
        </p>

        <div
          className="pt-2 border-t space-y-2"
          style={{ borderColor: 'var(--border-separator)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-medium shrink-0"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Service UUID
            </span>
            <CopyChip
              value={service.id}
              displayValue={shortUuid(service.id)}
              label={`Copy UUID for ${service.name}`}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-medium shrink-0"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Config Path
            </span>
            <CopyChip
              value={service.permission_config_path || ''}
              displayValue={service.permission_config_path || '—'}
              toastMessage="Copied permission config path"
              label={`Copy config path for ${service.name}`}
            />
          </div>
        </div>
      </div>

      {/* AST Synchronization Section */}
      <section
        aria-labelledby="service-sync-heading"
        className="rounded-xl border p-4 space-y-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h3
              id="service-sync-heading"
              className="text-sm font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              AST Permission Synchronization
            </h3>
            <p
              className="text-xs leading-normal mt-0.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Parses <code className="font-mono-code">add_permission()</code>{' '}
              declarations without executing the Python file.
            </p>
          </div>
          <button
            type="button"
            disabled={syncMutation.isPending}
            onClick={handleSynchronize}
            className="pressable btn-primary inline-flex items-center justify-center gap-2 min-h-[44px] sm:h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 shrink-0 ${syncMutation.isPending ? 'animate-spin' : ''}`}
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
            />
            <span>
              {syncMutation.isPending ? 'Synchronizing…' : 'Synchronize Now'}
            </span>
          </button>
        </div>

        {syncResult ? (
          <div
            role="status"
            className="animate-view rounded-xl border p-3 flex items-start gap-2.5 text-xs"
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
            <div className="space-y-0.5">
              <p className="font-semibold">
                Synchronized {syncResult.total} permission
                {syncResult.total === 1 ? '' : 's'}
              </p>
              <p style={{ color: 'var(--text-secondary)' }}>
                <span className="tabular-nums font-medium">
                  {syncResult.active}
                </span>{' '}
                active ·{' '}
                <span className="tabular-nums font-medium">
                  {syncResult.inactive}
                </span>{' '}
                inactive (omitted declarations keep role links)
              </p>
            </div>
          </div>
        ) : null}

        {syncError ? (
          <div
            role="alert"
            className="animate-view rounded-xl border p-3 text-xs space-y-1"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              borderColor: 'var(--status-danger-border)',
              color: 'var(--status-danger)',
            }}
          >
            <p className="font-semibold">{syncError}</p>
            <p style={{ color: 'var(--text-secondary)' }}>
              Transaction rolled back safely; existing permissions were not deactivated.
            </p>
          </div>
        ) : null}
      </section>

      {/* Owned Permissions Section */}
      <section aria-labelledby="service-perms-heading" className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <KeyRound
              className="w-4 h-4 shrink-0"
              strokeWidth={ICON_STROKE}
              style={{ color: 'var(--text-secondary)' }}
              aria-hidden="true"
            />
            <h3
              id="service-perms-heading"
              className="text-sm font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Owned Permissions ({filteredPermissions.length})
            </h3>
          </div>

          <SegmentedControl
            ariaLabel="Filter service permissions by status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPermLimit(LIST_SLICE_STEP);
            }}
            options={[
              { value: 'all', label: 'All' },
              { value: 'active', label: 'Active Only' },
            ]}
          />
        </div>

        <form onSubmit={(e) => e.preventDefault()} noValidate>
          <div className="relative">
            <label htmlFor={searchInputId} className="sr-only">
              Search service permissions
            </label>
            <Search
              className="w-4 h-4 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={ICON_STROKE}
              style={{ color: 'var(--text-tertiary)' }}
              aria-hidden="true"
            />
            <input
              id={searchInputId}
              type="search"
              placeholder="Filter permissions by key or description..."
              {...register('permQuery')}
              className="input-control w-full min-h-[44px] sm:h-10 pl-9 pr-3 rounded-xl text-[16px] sm:text-sm"
            />
          </div>
        </form>

        {permsQuery.isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="skeleton h-14 rounded-xl"
                aria-hidden="true"
              />
            ))}
          </div>
        ) : isPermsRestricted ? (
          <div
            className="rounded-xl border p-3.5 text-xs space-y-1"
            style={{
              backgroundColor: 'var(--status-warning-bg)',
              borderColor: 'var(--status-warning-border)',
              color: 'var(--status-warning)',
            }}
          >
            <p className="font-semibold">
              Permission listing restricted (403 Forbidden)
            </p>
            <p style={{ color: 'var(--text-secondary)' }}>
              Requires{' '}
              <code className="font-mono-code">
                {ACM_PERMISSIONS.SERVICE_PERMISSIONS_LIST}
              </code>
              .
            </p>
          </div>
        ) : permsQuery.isError ? (
          <div
            role="alert"
            className="rounded-xl border p-3.5 text-xs flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              borderColor: 'var(--status-danger-border)',
              color: 'var(--status-danger)',
            }}
          >
            <span>{extractErrorMessage(permsQuery.error)}</span>
            <button
              type="button"
              onClick={() => permsQuery.refetch()}
              className="underline font-semibold cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        ) : filteredPermissions.length === 0 ? (
          <div
            className="rounded-xl border p-4 text-center text-xs"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-separator)',
              color: 'var(--text-secondary)',
            }}
          >
            {permQuery
              ? 'No permissions match your search.'
              : 'No permissions synchronized yet for this service. Click Synchronize Now above.'}
          </div>
        ) : (
          <div className="space-y-2">
            <div
              className="rounded-xl border divide-y overflow-hidden"
              style={{
                borderColor: 'var(--border-separator)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              {visiblePermissions.map((perm) => (
                <div
                  key={perm.id}
                  className="p-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p
                      className="text-xs font-semibold font-mono-code wrap-anywhere"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {perm.name}
                    </p>
                    <p
                      className="text-xs mt-0.5 line-clamp-2"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {formatOptionalText(perm.description)}
                    </p>
                  </div>
                  <StatusBadge
                    variant={perm.is_active !== false ? 'success' : 'danger'}
                    dot
                  >
                    {perm.is_active !== false ? 'Active' : 'Inactive'}
                  </StatusBadge>
                </div>
              ))}
            </div>

            {hasMorePerms ? (
              <button
                type="button"
                onClick={() => setPermLimit((prev) => prev + LIST_SLICE_STEP)}
                className="pressable btn-subtle w-full min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer"
              >
                Show More ({filteredPermissions.length - visiblePermissions.length}{' '}
                remaining)
              </button>
            ) : null}
          </div>
        )}
      </section>

      {/* Secondary Lifecycle Actions */}
      <div
        className="pt-2 border-t flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: 'var(--border-separator)' }}
      >
        <button
          type="button"
          onClick={() => onEdit?.(service)}
          className="pressable btn-secondary inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer"
        >
          <Edit3
            className="w-4 h-4 shrink-0"
            strokeWidth={ICON_STROKE}
            aria-hidden="true"
          />
          <span>Edit Service</span>
        </button>

        <button
          type="button"
          onClick={() => onDeactivate?.(service)}
          className="pressable btn-danger inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer"
        >
          <PowerOff
            className="w-4 h-4 shrink-0"
            strokeWidth={ICON_STROKE}
            aria-hidden="true"
          />
          <span>Deactivate Service</span>
        </button>
      </div>
    </div>
  );
};

export const ServiceInspectorSheet = ({
  open,
  onClose,
  service = null,
  inspectorNonce = 0,
  initialSyncSummary = null,
  onEdit,
  onDeactivate,
}) => (
  <ResponsiveModal
    open={open}
    onClose={onClose}
    title={service?.name || 'Service Details'}
    icon={Server}
    maxWidth="640px"
    footer={
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onClose?.()}
          className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer w-full sm:w-auto"
        >
          Close
        </button>
      </div>
    }
  >
    {service ? (
      <ServiceInspectorBody
        key={`${service.id}-${inspectorNonce}`}
        service={service}
        initialSyncSummary={initialSyncSummary}
        onEdit={onEdit}
        onDeactivate={onDeactivate}
      />
    ) : null}
  </ResponsiveModal>
);

export default ServiceInspectorSheet;
