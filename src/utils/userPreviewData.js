/* ============================================================================
 * OFFLINE TESTING DATA & PROVIDER FOR USER-ORIENTED PANEL (/user)
 * Strictly disconnected from live backend endpoints & real routes.
 * Swap getSnapshot() / getGrantingRoles() when GET /access-control/me* is ready.
 * ============================================================================ */

const PREVIEW_SVC_ACM_ID = 'a1000001-0000-4000-8000-000000000001';
const PREVIEW_SVC_TMS_ID = 'a1000001-0000-4000-8000-000000000002';

export const USER_PREVIEW_PROFILES = [
  {
    key: 'readonly',
    label: 'Read-Only User',
    email: 'viewer@company.com',
    hint: 'User Panel · Permissions View',
  },
  {
    key: 'basic',
    label: 'Basic User',
    email: 'member@company.com',
    hint: 'User Panel · Signed-In State',
  },
];

export const USER_PREVIEW_SERVICES = [
  {
    id: PREVIEW_SVC_ACM_ID,
    identifier: 'access_control',
    name: 'Access Control Module',
    description: 'Core RBAC authorization service',
    permission_config_path: '/opt/acm/permissions/acm_permissions.py',
    is_active: true,
    deleted_at: null,
  },
  {
    id: PREVIEW_SVC_TMS_ID,
    identifier: 'tms',
    name: 'Task Management System',
    description: 'TMS authorization service',
    permission_config_path: '/opt/acm/permissions/tms.py',
    is_active: true,
    deleted_at: null,
  },
];

export const USER_PREVIEW_PERMISSIONS = [
  {
    id: 'b2000001-0000-4000-8000-000000000013',
    name: 'access_control.permission.list',
    description: 'List synchronized permissions',
    service_id: PREVIEW_SVC_ACM_ID,
    is_active: true,
    metadata_json: null,
  },
  {
    id: 'b2000001-0000-4000-8000-000000000014',
    name: 'access_control.permission.read',
    description: 'Read a single permission definition',
    service_id: PREVIEW_SVC_ACM_ID,
    is_active: true,
    metadata_json: null,
  },
  {
    id: 'b2000001-0000-4000-8000-000000000016',
    name: 'access_control.service.list',
    description: 'List active services',
    service_id: PREVIEW_SVC_ACM_ID,
    is_active: true,
    metadata_json: null,
  },
  {
    id: 'b2000002-0000-4000-8000-000000000001',
    name: 'tms.read.task',
    description: 'Read tasks',
    service_id: PREVIEW_SVC_TMS_ID,
    is_active: true,
    metadata_json: null,
  },
  {
    id: 'b2000002-0000-4000-8000-000000000002',
    name: 'tms.write.task',
    description: 'Create and update tasks',
    service_id: PREVIEW_SVC_TMS_ID,
    is_active: true,
    metadata_json: { scope: 'project' },
  },
  {
    id: 'b2000002-0000-4000-8000-000000000003',
    name: 'tms.read.report',
    description: 'Read task management reports',
    service_id: PREVIEW_SVC_TMS_ID,
    is_active: true,
    metadata_json: null,
  },
  {
    id: 'b2000002-0000-4000-8000-000000000004',
    name: 'tms.export.legacy',
    description: 'Deprecated CSV export permission omitted in latest configuration sync',
    service_id: PREVIEW_SVC_TMS_ID,
    is_active: false,
    metadata_json: null,
  },
];

const USER_PREVIEW_ROLES = [
  {
    id: 'c3000001-0000-4000-8000-000000000002',
    name: 'Manager',
    description: 'Management role',
    is_active: true,
    deleted_at: null,
  },
  {
    id: 'c3000001-0000-4000-8000-000000000003',
    name: 'Task Viewer',
    description: null,
    is_active: true,
    deleted_at: null,
  },
  {
    id: 'c3000001-0000-4000-8000-000000000005',
    name: 'Permissions Reader',
    description: 'Read-only access to browse synchronized permissions and service metadata',
    is_active: true,
    deleted_at: null,
  },
  {
    id: 'c3000001-0000-4000-8000-000000000004',
    name: 'Legacy Exporter',
    description: 'Retired export role retained for audit history',
    is_active: false,
    deleted_at: '2026-10-15T14:20:00Z',
  },
];

const USER_PREVIEW_PERM_ROLES_MAP = {
  'b2000001-0000-4000-8000-000000000013': [USER_PREVIEW_ROLES[2]],
  'b2000001-0000-4000-8000-000000000014': [USER_PREVIEW_ROLES[2]],
  'b2000001-0000-4000-8000-000000000016': [USER_PREVIEW_ROLES[2]],
  'b2000002-0000-4000-8000-000000000001': [USER_PREVIEW_ROLES[0], USER_PREVIEW_ROLES[1]],
  'b2000002-0000-4000-8000-000000000002': [USER_PREVIEW_ROLES[0]],
  'b2000002-0000-4000-8000-000000000003': [USER_PREVIEW_ROLES[0]],
  'b2000002-0000-4000-8000-000000000004': [USER_PREVIEW_ROLES[0], USER_PREVIEW_ROLES[3]],
};

/**
 * Create an offline User Panel provider without calling any HTTP endpoints.
 * @param {'readonly' | 'basic'} previewProfile
 */
export const createPreviewUserPermissionsProvider = (previewProfile = 'readonly') => {
  const canListPermissions = previewProfile === 'readonly';
  const canListServices = previewProfile === 'readonly';

  return {
    source: 'offline-testing-preview',
    canListPermissions,
    canListServices,
    canListPermissionRoles: false,
    getSnapshot() {
      return {
        permissions: canListPermissions ? USER_PREVIEW_PERMISSIONS : [],
        services: canListServices ? USER_PREVIEW_SERVICES : [],
      };
    },
    getGrantingRoles(permissionId) {
      return canListPermissions ? USER_PREVIEW_PERM_ROLES_MAP[permissionId] || null : null;
    },
  };
};
