import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  KeyRound,
  Search,
  Shield,
  X,
} from 'lucide-react';
import {
  useRolePermissionsQuery,
  useSaveRolePermissionsMutation,
} from '../../app/query/useRolesQueries';
import {
  ACM_PERMISSIONS,
  ICON_STROKE,
  extractErrorMessage,
  formatOptionalText,
  groupPermissionsByService,
  shortUuid,
} from '../../utils/rbacHelpers';
import { EmptyState } from '../ui/EmptyState';
import { RestrictedAccessState } from '../ui/RestrictedAccessState';
import { SearchableCombobox } from '../ui/SearchableCombobox';
import { SelectControl } from '../ui/SelectControl';
import { SkeletonTable } from '../ui/SkeletonTable';
import { StatusBadge } from '../ui/StatusBadge';
import { ToggleSwitch } from '../ui/ToggleSwitch';
import { DiffReviewSheet } from './DiffReviewSheet';

const MobileRoleSelector = ({ roles, selectedRoleId, onSelectRole }) => {
  const { register } = useForm({
    values: { roleId: selectedRoleId || '' },
    mode: 'onTouched',
  });

  const roleOptions = roles.map((r) => ({
    value: r.id,
    label: r.name,
  }));

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      noValidate
      className="min-w-0 space-y-1.5"
    >
      <label
        htmlFor="target-role-select"
        className="block text-xs font-medium"
        style={{ color: 'var(--text-secondary)' }}
      >
        Target Role
      </label>
      {roles.length > 15 ? (
        <SearchableCombobox
          id="target-role-select"
          options={roleOptions}
          value={selectedRoleId || ''}
          onChange={(nextId) => onSelectRole?.(nextId)}
          placeholder="Select target role..."
          searchPlaceholder="Filter roles..."
          triggerClassName="font-semibold"
        />
      ) : (
        <SelectControl
          id="target-role-select"
          selectClassName="font-semibold"
          {...register('roleId', {
            onChange: (event) => {
              onSelectRole?.(event.target.value);
            },
          })}
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </SelectControl>
      )}
    </form>
  );
};

const RoleAccessWorkspace = ({
  selectedRole,
  roles,
  filteredRoles,
  roleSearchControl,
  roleQueryText,
  onClearRoleSearch,
  catalogPermissions,
  services,
  servicesForbidden,
  selfRoleId,
  isOwnActiveRole,
  onSelectRole,
}) => {
  const rolePermsQuery = useRolePermissionsQuery(selectedRole.id, {
    skipErrorToast: true,
  });
  const saveMutation = useSaveRolePermissionsMutation();

  const [overrides, setOverrides] = useState({});
  const [accordionOverrides, setAccordionOverrides] = useState({});
  const [diffOpen, setDiffOpen] = useState(false);
  const [saveOutcome, setSaveOutcome] = useState(null);

  const {
    control: filterControl,
    reset: resetFilters,
    setValue: setFilterValue,
  } = useForm({
    defaultValues: {
      query: '',
      serviceId: 'all',
      grantFilter: 'all',
    },
    mode: 'onTouched',
  });

  const watchedFilters = useWatch({ control: filterControl });
  const queryText = (watchedFilters?.query || '').trim().toLowerCase();
  const serviceFilter = watchedFilters?.serviceId || 'all';
  const grantFilter = watchedFilters?.grantFilter || 'all';

  const baselinePerms = Array.isArray(rolePermsQuery.data)
    ? rolePermsQuery.data
    : [];

  const baselineSet = new Set(baselinePerms.map((p) => p.id).filter(Boolean));

  const mergedPermissionsMap = new Map();
  for (const perm of catalogPermissions) {
    if (perm?.id) mergedPermissionsMap.set(perm.id, perm);
  }
  for (const perm of baselinePerms) {
    if (perm?.id && !mergedPermissionsMap.has(perm.id)) {
      mergedPermissionsMap.set(perm.id, perm);
    }
  }
  const mergedPermissions = Array.from(mergedPermissionsMap.values());

  const permissionsById = mergedPermissionsMap;

  const serviceById = {};
  for (const svc of services) {
    if (svc?.id) serviceById[svc.id] = svc;
  }

  const serviceOptions = (() => {
    if (!servicesForbidden && services.length > 0) {
      return services.map((s) => ({
        value: s.id,
        label: s.name || s.identifier || shortUuid(s.id),
      }));
    }
    const seen = new Set();
    const list = [];
    for (const perm of mergedPermissions) {
      if (perm?.service_id && !seen.has(perm.service_id)) {
        seen.add(perm.service_id);
        list.push({
          value: perm.service_id,
          label: shortUuid(perm.service_id),
        });
      }
    }
    return list;
  })();

  const stagedAddIds = [];
  const stagedRemoveIds = [];
  for (const [permId, targetEnabled] of Object.entries(overrides)) {
    const inBaseline = baselineSet.has(permId);
    if (targetEnabled && !inBaseline) {
      stagedAddIds.push(permId);
    } else if (!targetEnabled && inBaseline) {
      stagedRemoveIds.push(permId);
    }
  }
  const addedPermissions = stagedAddIds
    .map((id) => permissionsById.get(id))
    .filter(Boolean);
  const removedPermissions = stagedRemoveIds
    .map((id) => permissionsById.get(id))
    .filter(Boolean);

  const pendingCount = stagedAddIds.length + stagedRemoveIds.length;

  const hasActiveFilter =
    Boolean(queryText) || serviceFilter !== 'all' || grantFilter !== 'all';

  const getEffectiveChecked = (permId) =>
    Object.prototype.hasOwnProperty.call(overrides, permId)
      ? overrides[permId]
      : baselineSet.has(permId);

  const filteredPermissions = mergedPermissions.filter((p) => {
    if (serviceFilter !== 'all' && p.service_id !== serviceFilter) {
      return false;
    }
    if (grantFilter === 'granted' && !baselineSet.has(p.id)) {
      return false;
    }
    if (
      grantFilter === 'staged' &&
      !Object.prototype.hasOwnProperty.call(overrides, p.id)
    ) {
      return false;
    }
    if (queryText) {
      const svc = serviceById[p.service_id];
      const matches =
        (p.name || '').toLowerCase().includes(queryText) ||
        (p.description || '').toLowerCase().includes(queryText) ||
        (p.id || '').toLowerCase().includes(queryText) ||
        (svc?.name || '').toLowerCase().includes(queryText) ||
        (svc?.identifier || '').toLowerCase().includes(queryText);
      if (!matches) return false;
    }
    return true;
  });

  const groupedServices = groupPermissionsByService(filteredPermissions, services);

  const isServiceOpen = (serviceId) => {
    if (Object.prototype.hasOwnProperty.call(accordionOverrides, serviceId)) {
      return accordionOverrides[serviceId];
    }
    return hasActiveFilter || groupedServices.length <= 3;
  };

  const allServicesOpen =
    groupedServices.length > 0 &&
    groupedServices.every(({ service }) => isServiceOpen(service.id));

  const toggleServiceAccordion = (serviceId) => {
    const currentlyOpen = isServiceOpen(serviceId);
    setAccordionOverrides((prev) => ({
      ...prev,
      [serviceId]: !currentlyOpen,
    }));
  };

  const handleToggleAllServices = () => {
    const nextOpen = !allServicesOpen;
    const nextMap = {};
    for (const { service } of groupedServices) {
      nextMap[service.id] = nextOpen;
    }
    setAccordionOverrides(nextMap);
  };

  const togglePerm = (perm) => {
    if (!perm?.id) return;
    const current = getEffectiveChecked(perm.id);
    if (!current && perm.is_active === false) {
      return;
    }
    const next = !current;
    const inBaseline = baselineSet.has(perm.id);
    setSaveOutcome(null);
    setOverrides((prev) => {
      const updated = { ...prev };
      if (next === inBaseline) {
        delete updated[perm.id];
      } else {
        updated[perm.id] = next;
      }
      return updated;
    });
  };

  const handleBulkGroup = (perms, enable) => {
    setSaveOutcome(null);
    setOverrides((prev) => {
      const updated = { ...prev };
      for (const perm of perms) {
        if (!perm?.id) continue;
        if (enable && perm.is_active === false) continue;
        const inBaseline = baselineSet.has(perm.id);
        if (enable === inBaseline) {
          delete updated[perm.id];
        } else {
          updated[perm.id] = enable;
        }
      }
      return updated;
    });
  };

  const handleDiscardAll = () => {
    setOverrides({});
    setSaveOutcome(null);
  };

  const handleSaveChanges = async () => {
    if (pendingCount === 0 || !selectedRole?.id) {
      return;
    }
    setSaveOutcome(null);
    try {
      const result = await saveMutation.mutateAsync({
        roleId: selectedRole.id,
        toAdd: stagedAddIds,
        toRemove: stagedRemoveIds,
      });

      const succeededIds = new Set([
        ...result.succeededAddIds,
        ...result.succeededRemoveIds,
      ]);

      setOverrides((prev) => {
        const next = {};
        for (const [permId, value] of Object.entries(prev)) {
          if (!succeededIds.has(permId)) {
            next[permId] = value;
          }
        }
        return next;
      });

      const failedCount =
        result.failedAddIds.length + result.failedRemoveIds.length;
      const succeededCount = succeededIds.size;

      setDiffOpen(false);
      if (failedCount === 0) {
        setSaveOutcome({
          type: 'success',
          succeededCount,
          failedItems: [],
        });
      } else {
        setSaveOutcome({
          type: 'partial',
          succeededCount,
          failedItems: result.errors.map((entry) => ({
            id: entry.permissionId,
            name:
              permissionsById.get(entry.permissionId)?.name ||
              entry.permissionId,
            action: entry.type === 'add' ? 'Grant' : 'Revoke',
            reason: extractErrorMessage(entry.error),
          })),
        });
      }
    } catch (err) {
      setDiffOpen(false);
      setSaveOutcome({
        type: 'error',
        succeededCount: 0,
        failedItems: [
          {
            id: 'batch',
            name: 'Save changes',
            action: 'Save',
            reason: extractErrorMessage(err),
          },
        ],
      });
    }
  };

  const hasActiveFilterCheck = hasActiveFilter;
  const rolePermsStatus = rolePermsQuery.error?.status;

  return (
    <div className="space-y-4">
      {/* Variation A1: Unified Hairline-Divided Split Workspace */}
      <div
        className="rounded-2xl border overflow-hidden grid grid-cols-1 lg:grid-cols-12 lg:h-[calc(100dvh-168px)] lg:min-h-[540px]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {/* Left Rail: Role Switcher + Docked Staged Changes Footer */}
        <aside
          aria-label="Roles selector and staged changes"
          className="lg:col-span-4 xl:col-span-3 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-separator)',
          }}
        >
          {/* Mobile Compact Picker (< lg) */}
          <div className="lg:hidden p-3.5">
            <MobileRoleSelector
              roles={roles}
              selectedRoleId={selectedRole.id}
              onSelectRole={onSelectRole}
            />
          </div>

          {/* Desktop Role Search Header (>= lg) */}
          <div
            className="hidden lg:block p-3.5 border-b space-y-2.5 shrink-0"
            style={{ borderColor: 'var(--border-separator)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                Roles ({roles.length})
              </span>
              {roleQueryText ? (
                <button
                  type="button"
                  onClick={onClearRoleSearch}
                  className="text-xs font-medium hover:underline cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Clear
                </button>
              ) : null}
            </div>
            <form
              onSubmit={(e) => e.preventDefault()}
              noValidate
              className="relative"
            >
              <label htmlFor="rail-role-search" className="sr-only">
                Search roles
              </label>
              <Search
                className="w-3.5 h-3.5 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={ICON_STROKE}
                style={{ color: 'var(--text-tertiary)' }}
                aria-hidden="true"
              />
              <Controller
                name="roleQuery"
                control={roleSearchControl}
                render={({ field }) => (
                  <input
                    id="rail-role-search"
                    type="search"
                    placeholder="Search roles..."
                    {...field}
                    value={field.value ?? ''}
                    className="input-control w-full h-9 pl-8 pr-3 rounded-lg text-xs"
                  />
                )}
              />
            </form>
          </div>

          {/* Desktop Scrollable Roles List (>= lg) */}
          <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
            {filteredRoles.length === 0 ? (
              <p
                className="text-xs p-3 text-center"
                style={{ color: 'var(--text-secondary)' }}
              >
                No roles match "{roleQueryText}".
              </p>
            ) : (
              filteredRoles.map((role) => {
                const isSelected = role.id === selectedRole.id;
                const isSelf = Boolean(selfRoleId && role.id === selfRoleId);
                return (
                  <button
                    key={role.id}
                    type="button"
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => onSelectRole?.(role.id)}
                    className="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--bg-surface)'
                        : 'transparent',
                      border: isSelected
                        ? '1px solid var(--border-strong)'
                        : '1px solid transparent',
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-sm truncate ${isSelected ? 'font-semibold' : 'font-medium'}`}
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {role.name}
                        </span>
                        {isSelf ? (
                          <span
                            className="text-[10px] font-medium px-1.5 py-0.5 rounded-md border shrink-0"
                            style={{
                              backgroundColor: 'var(--status-warning-bg)',
                              borderColor: 'var(--status-warning-border)',
                              color: 'var(--status-warning)',
                            }}
                          >
                            Yours
                          </span>
                        ) : null}
                      </div>
                      {role.description ? (
                        <p
                          className="text-[11px] truncate mt-0.5"
                          style={{ color: 'var(--text-tertiary)' }}
                        >
                          {role.description}
                        </p>
                      ) : null}
                    </div>

                    {isSelected ? (
                      <span
                        className="text-xs tabular-nums font-medium shrink-0"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {rolePermsQuery.isLoading
                          ? '…'
                          : `${baselineSet.size} grants`}
                      </span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>

          {/* Desktop Seamlessly Docked Staged Changes Footer (>= lg) */}
          <div
            className="hidden lg:block border-t p-3.5 shrink-0 space-y-2.5"
            style={{
              borderColor: 'var(--border-separator)',
              backgroundColor:
                pendingCount > 0 ? 'var(--bg-surface)' : 'var(--bg-elevated)',
            }}
          >
            {pendingCount > 0 ? (
              <>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className="font-semibold tabular-nums"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {pendingCount} staged
                  </span>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    {stagedAddIds.length > 0 ? (
                      <StatusBadge variant="success">
                        +{stagedAddIds.length} Grant
                      </StatusBadge>
                    ) : null}
                    {stagedRemoveIds.length > 0 ? (
                      <StatusBadge variant="danger">
                        -{stagedRemoveIds.length} Revoke
                      </StatusBadge>
                    ) : null}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    disabled={saveMutation.isPending}
                    onClick={() => setDiffOpen(true)}
                    className="pressable btn-primary w-full h-9 px-3 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {saveMutation.isPending
                      ? 'Saving Changes…'
                      : `Review & Save (${pendingCount})`}
                  </button>
                  <button
                    type="button"
                    disabled={saveMutation.isPending}
                    onClick={handleDiscardAll}
                    className="pressable btn-ghost w-full h-8 px-3 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-50"
                  >
                    Discard
                  </button>
                </div>
              </>
            ) : (
              <div
                className="flex items-center justify-between gap-2 text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <CheckCircle2
                    className="w-3.5 h-3.5 shrink-0"
                    strokeWidth={ICON_STROKE}
                    style={{ color: 'var(--text-tertiary)' }}
                    aria-hidden="true"
                  />
                  <span className="truncate">All changes saved</span>
                </span>
                <span
                  className="tabular-nums shrink-0"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  {rolePermsQuery.isLoading ? '…' : `${baselineSet.size} grants`}
                </span>
              </div>
            )}
          </div>
        </aside>

        {/* Right Pane: Integrated Toolbar + Borderless Permission Rows */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-h-0">
          {/* Integrated Role Header & Filter Bar */}
          <div
            className="border-b px-4 sm:px-5 py-3 space-y-2.5 shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                <Shield
                  className="w-4 h-4 shrink-0"
                  strokeWidth={ICON_STROKE}
                  style={{ color: 'var(--text-secondary)' }}
                  aria-hidden="true"
                />
                <h2
                  className="text-sm sm:text-base font-semibold truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {selectedRole.name}
                </h2>
                {isOwnActiveRole ? (
                  <StatusBadge variant="warning" icon={AlertTriangle}>
                    Your Active Role
                  </StatusBadge>
                ) : null}
                {pendingCount > 0 ? (
                  <StatusBadge variant="accent">
                    <span className="tabular-nums">{pendingCount}</span> Staged
                  </StatusBadge>
                ) : null}
              </div>

              <span
                className="text-xs tabular-nums shrink-0"
                style={{ color: 'var(--text-tertiary)' }}
              >
                {rolePermsQuery.isLoading
                  ? 'Loading…'
                  : `${baselineSet.size} baseline grants`}
              </span>
            </div>

            <form
              onSubmit={(e) => e.preventDefault()}
              noValidate
              className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2"
            >
              <div className="relative flex-1 min-w-[180px]">
                <label htmlFor="role-perm-search" className="sr-only">
                  Search Permissions
                </label>
                <Search
                  className="w-3.5 h-3.5 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={ICON_STROKE}
                  style={{ color: 'var(--text-tertiary)' }}
                  aria-hidden="true"
                />
                <Controller
                  name="query"
                  control={filterControl}
                  render={({ field }) => (
                    <input
                      id="role-perm-search"
                      type="search"
                      placeholder="Search permissions..."
                      {...field}
                      value={field.value ?? ''}
                      className="input-control w-full min-h-[44px] sm:h-9 pl-8 pr-3 rounded-xl text-[16px] sm:text-xs"
                    />
                  )}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="w-full sm:w-[184px]">
                  <label htmlFor="role-perm-service" className="sr-only">
                    Service
                  </label>
                  <Controller
                    name="serviceId"
                    control={filterControl}
                    render={({ field }) => (
                      <SelectControl
                        id="role-perm-service"
                        selectClassName="sm:h-9 sm:min-h-[36px] text-xs"
                        {...field}
                        value={field.value ?? 'all'}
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

                <div
                  className="inline-flex items-center gap-1 p-1 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-separator)',
                  }}
                >
                  {[
                    { value: 'all', label: 'All' },
                    { value: 'granted', label: 'Granted' },
                    { value: 'staged', label: `Staged (${pendingCount})` },
                  ].map((item) => {
                    const active = grantFilter === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setFilterValue('grantFilter', item.value, {
                            shouldDirty: true,
                          })
                        }
                        className={`pressable h-7 px-2.5 rounded-lg text-xs font-medium cursor-pointer tabular-nums ${active ? 'btn-primary' : 'btn-ghost'
                          }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {groupedServices.length > 1 ? (
                  <button
                    type="button"
                    onClick={handleToggleAllServices}
                    className="pressable btn-ghost h-9 px-2.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    {allServicesOpen ? 'Collapse All' : 'Expand All'}
                  </button>
                ) : null}

                {hasActiveFilterCheck ? (
                  <button
                    type="button"
                    onClick={() =>
                      resetFilters({
                        query: '',
                        serviceId: 'all',
                        grantFilter: 'all',
                      })
                    }
                    className="pressable btn-secondary h-9 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                  >
                    Reset
                  </button>
                ) : null}
              </div>
            </form>
          </div>

          {/* Scrollable Permissions Body */}
          <div className="flex-1 min-h-0 lg:overflow-y-auto">
            {servicesForbidden || saveOutcome ? (
              <div className="px-4 sm:px-5 pt-3 space-y-2.5">
                {servicesForbidden ? (
                  <div
                    className="rounded-xl border p-3 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-separator)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Service catalog metadata requires{' '}
                    <code className="font-mono-code">
                      {ACM_PERMISSIONS.SERVICE_LIST}
                    </code>
                    . Grouping permissions by service UUID instead.
                  </div>
                ) : null}

                {saveOutcome ? (
                  <div
                    role="status"
                    className="rounded-xl border p-3.5 space-y-2 text-xs sm:text-sm animate-view"
                    style={{
                      backgroundColor:
                        saveOutcome.type === 'success'
                          ? 'var(--status-success-bg)'
                          : 'var(--status-danger-bg)',
                      borderColor:
                        saveOutcome.type === 'success'
                          ? 'var(--status-success-border)'
                          : 'var(--status-danger-border)',
                      color:
                        saveOutcome.type === 'success'
                          ? 'var(--status-success)'
                          : 'var(--status-danger)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0 font-medium">
                        {saveOutcome.type === 'success' ? (
                          <CheckCircle2
                            className="w-4 h-4 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                          />
                        ) : (
                          <AlertTriangle
                            className="w-4 h-4 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">
                          {saveOutcome.type === 'success'
                            ? `All ${saveOutcome.succeededCount} permission changes saved.`
                            : `${saveOutcome.succeededCount} succeeded, ${saveOutcome.failedItems.length} failed (failed changes remain staged).`}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label="Dismiss save status"
                        onClick={() => setSaveOutcome(null)}
                        className="btn-ghost w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <X
                          className="w-4 h-4 shrink-0"
                          strokeWidth={ICON_STROKE}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                    {saveOutcome.failedItems.length > 0 ? (
                      <ul
                        className="space-y-1 text-xs pl-6 list-disc"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {saveOutcome.failedItems.map((item) => (
                          <li key={`${item.action}-${item.id}`}>
                            <strong style={{ color: 'var(--text-primary)' }}>
                              {item.action}
                            </strong>{' '}
                            <code className="font-mono-code">{item.name}</code>:{' '}
                            {item.reason}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {rolePermsQuery.isError ? (
              <div className="p-4 sm:p-5">
                <RestrictedAccessState
                  status={rolePermsStatus || 500}
                  requiredPermission={
                    rolePermsStatus === 403
                      ? ACM_PERMISSIONS.ROLE_PERMISSIONS_LIST
                      : undefined
                  }
                  message={
                    rolePermsStatus === 403
                      ? undefined
                      : extractErrorMessage(rolePermsQuery.error)
                  }
                  onRetry={() => rolePermsQuery.refetch()}
                />
              </div>
            ) : rolePermsQuery.isLoading ? (
              <div className="p-4 sm:p-5">
                <SkeletonTable rows={6} />
              </div>
            ) : groupedServices.length === 0 ? (
              <div className="p-4 sm:p-5">
                <EmptyState
                  icon={KeyRound}
                  title="No permissions match your current filters."
                  description="Clear or adjust the search and service filters to view permissions."
                  actionLabel={hasActiveFilterCheck ? 'Reset Filters' : undefined}
                  onAction={
                    hasActiveFilterCheck
                      ? () =>
                        resetFilters({
                          query: '',
                          serviceId: 'all',
                          grantFilter: 'all',
                        })
                      : undefined
                  }
                />
              </div>
            ) : (
              <div>
                {groupedServices.map(({ service, permissions }, groupIndex) => {
                  const enabledCount = permissions.filter((p) =>
                    getEffectiveChecked(p.id),
                  ).length;
                  const expanded = isServiceOpen(service.id);

                  return (
                    <div key={service.id}>
                      <div
                        onClick={() => toggleServiceAccordion(service.id)}
                        role="button"
                        tabIndex={0}
                        aria-expanded={expanded}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleServiceAccordion(service.id);
                          }
                        }}
                        className={`sticky top-0 z-10 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none ${groupIndex === 0 ? 'border-b' : 'border-y'
                          }`}
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-separator)',
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <ChevronDown
                            data-open={expanded ? 'true' : 'false'}
                            className="accordion-chevron w-4 h-4 shrink-0"
                            strokeWidth={ICON_STROKE}
                            style={{ color: 'var(--text-secondary)' }}
                            aria-hidden="true"
                          />
                          <h3
                            className="text-xs font-semibold uppercase tracking-wider truncate"
                            title={service.name}
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {service.name}
                          </h3>
                          <span
                            className="text-[11px] font-mono-code px-1.5 py-0.5 rounded-md border"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-separator)',
                              color: 'var(--text-tertiary)',
                            }}
                          >
                            {service.identifier}
                          </span>
                          <span
                            className="text-xs tabular-nums"
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            {enabledCount}/{permissions.length}
                          </span>
                          {service.is_active === false ? (
                            <StatusBadge variant="warning" dot>
                              Inactive Service
                            </StatusBadge>
                          ) : null}
                        </div>

                        <div
                          className="flex items-center gap-1.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleBulkGroup(permissions, true)}
                            className="pressable btn-secondary h-7 px-2.5 rounded-lg text-xs font-medium cursor-pointer"
                          >
                            Enable All
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBulkGroup(permissions, false)}
                            className="pressable btn-ghost h-7 px-2.5 rounded-lg text-xs font-medium cursor-pointer"
                          >
                            Clear All
                          </button>
                        </div>
                      </div>

                      <div
                        className="accordion-content"
                        data-open={expanded ? 'true' : 'false'}
                      >
                        <div className="accordion-inner">
                          <div
                            className="divide-y"
                            style={{ borderColor: 'var(--border-separator)' }}
                          >
                            {permissions.map((perm) => {
                              const isGranted = getEffectiveChecked(perm.id);
                              const isStaged =
                                Object.prototype.hasOwnProperty.call(
                                  overrides,
                                  perm.id,
                                );
                              const isInactive = perm.is_active === false;

                              let stateLabel = isGranted
                                ? 'Allowed'
                                : 'Not granted';
                              let stateVariant = isGranted
                                ? 'success'
                                : 'neutral';
                              if (isStaged && isGranted) {
                                stateLabel = 'Staged Add';
                                stateVariant = 'accent';
                              } else if (isStaged && !isGranted) {
                                stateLabel = 'Staged Remove';
                                stateVariant = 'danger';
                              }

                              return (
                                <div
                                  key={perm.id}
                                  className="table-row-hover row-contain px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span
                                        className="text-sm font-semibold font-mono-code wrap-anywhere"
                                        style={{ color: 'var(--text-primary)' }}
                                      >
                                        {perm.name}
                                      </span>
                                      {isInactive ? (
                                        <StatusBadge variant="danger" dot>
                                          Inactive
                                        </StatusBadge>
                                      ) : null}
                                    </div>
                                    <p
                                      className="text-xs sm:text-sm leading-normal max-w-[65ch]"
                                      style={{ color: 'var(--text-secondary)' }}
                                    >
                                      {formatOptionalText(perm.description)}
                                    </p>
                                    {isInactive && !isGranted ? (
                                      <p
                                        className="text-xs"
                                        style={{ color: 'var(--text-tertiary)' }}
                                      >
                                        Inactive permissions cannot be assigned
                                      </p>
                                    ) : null}
                                    {isInactive && isGranted ? (
                                      <p
                                        className="text-xs"
                                        style={{ color: 'var(--status-warning)' }}
                                      >
                                        Inactive permission currently assigned —
                                        toggle off to remove
                                      </p>
                                    ) : null}
                                  </div>

                                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                    <StatusBadge variant={stateVariant}>
                                      {stateLabel}
                                    </StatusBadge>
                                    <ToggleSwitch
                                      checked={isGranted}
                                      disabled={!isGranted && isInactive}
                                      onChange={() => togglePerm(perm)}
                                      ariaLabel={`Toggle ${perm.name}`}
                                    />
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
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Pending Action Bar (< lg) */}
      {pendingCount > 0 ? (
        <div className="lg:hidden sticky bottom-4 z-20 animate-sheet">
          <div
            className="rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <div className="flex items-center gap-2 flex-wrap text-sm">
              <span
                className="font-semibold tabular-nums"
                style={{ color: 'var(--text-primary)' }}
              >
                {pendingCount} staged
              </span>
              {stagedAddIds.length > 0 ? (
                <StatusBadge variant="success">
                  +{stagedAddIds.length} Grant
                </StatusBadge>
              ) : null}
              {stagedRemoveIds.length > 0 ? (
                <StatusBadge variant="danger">
                  -{stagedRemoveIds.length} Revoke
                </StatusBadge>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={handleDiscardAll}
                className="pressable btn-ghost min-h-[44px] px-3 rounded-xl text-sm font-medium cursor-pointer disabled:opacity-50"
              >
                Discard
              </button>
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => setDiffOpen(true)}
                className="pressable btn-primary flex-1 sm:flex-initial min-h-[44px] px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {saveMutation.isPending
                  ? 'Saving…'
                  : `Review & Save (${pendingCount})`}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <DiffReviewSheet
        open={diffOpen}
        onClose={() => setDiffOpen(false)}
        roleName={selectedRole.name}
        addedPermissions={addedPermissions}
        removedPermissions={removedPermissions}
        serviceById={serviceById}
        isOwnActiveRole={isOwnActiveRole}
        onDiscardAll={handleDiscardAll}
        onConfirmSave={handleSaveChanges}
        isSaving={saveMutation.isPending}
      />
    </div>
  );
};

export const RoleAccessEditor = ({
  roles = [],
  permissions = [],
  services = [],
  servicesForbidden = false,
  selectedRoleId = '',
  onSelectRole,
  selfRoleId = null,
}) => {
  const {
    control: roleSearchControl,
    reset: resetRoleSearch,
  } = useForm({
    defaultValues: { roleQuery: '' },
    mode: 'onTouched',
  });

  const roleQuery = (
    useWatch({ control: roleSearchControl, name: 'roleQuery' }) ?? ''
  )
    .trim()
    .toLowerCase();

  if (roles.length === 0) {
    return (
      <EmptyState
        icon={KeyRound}
        title="No Active Roles Available"
        description="Create an active role on the Roles & Creation page before managing role permissions."
      />
    );
  }

  const selectedRole =
    roles.find((role) => role.id === selectedRoleId) || roles[0];

  const isOwnActiveRole = Boolean(
    selfRoleId && selectedRole.id && selfRoleId === selectedRole.id,
  );

  const filteredRoles = !roleQuery
    ? roles
    : roles.filter(
      (role) =>
        (role.name || '').toLowerCase().includes(roleQuery) ||
        (role.description || '').toLowerCase().includes(roleQuery) ||
        (role.id || '').toLowerCase().includes(roleQuery),
    );

  return (
    <RoleAccessWorkspace
      key={selectedRole.id}
      selectedRole={selectedRole}
      roles={roles}
      filteredRoles={filteredRoles}
      roleSearchControl={roleSearchControl}
      roleQueryText={roleQuery}
      onClearRoleSearch={() => resetRoleSearch({ roleQuery: '' })}
      catalogPermissions={permissions}
      services={services}
      servicesForbidden={servicesForbidden}
      selfRoleId={selfRoleId}
      isOwnActiveRole={isOwnActiveRole}
      onSelectRole={onSelectRole}
    />
  );
};

export default RoleAccessEditor;
