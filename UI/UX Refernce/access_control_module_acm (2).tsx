import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Shield,
  Plus,
  Search,
  Sun,
  Moon,
  ChevronRight,
  ChevronDown,
  Check,
  X,
  Trash2,
  Edit3,
  Copy,
  AlertTriangle,
  CheckCircle2,
  Ban,
  KeyRound,
  Info,
  UserCheck,
  Lock,
  LogOut,
  User,
  Eye,
  EyeOff,
  Menu,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react';

/* ============================================================================
 * 1. ACCESS CONTROL DATA MODELS & GRANULAR PERMISSIONS (Backend-Aligned Preview)
 * - RoleRead:       { id, name, description, is_active, deleted_at }
 * - PermissionRead: { id, name, description, service_id, is_active, metadata_json }
 * - ServiceRead:    { id, identifier, name, description, permission_config_path, is_active, deleted_at }
 * - UserRoleRead:   { user_id, role_id, assigned_at }
 * ============================================================================ */

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isValidUuid = (value) => UUID_REGEX.test(String(value || '').trim());

const generateUuid = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const shortUuid = (uuid) =>
  uuid && uuid.length > 13 ? `${uuid.slice(0, 8)}…${uuid.slice(-4)}` : uuid || '';

const formatIsoTimestamp = (iso) => {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

const formatOptionalText = (text, fallback = 'No description provided') => {
  const cleaned = typeof text === 'string' ? text.trim() : '';
  return cleaned || fallback;
};

const ICON_STROKE = 1.75;

const copyToClipboard = (value) => {
  let copiedOk = false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    copiedOk = document.execCommand('copy');
    document.body.removeChild(textarea);
  } catch {
    copiedOk = false;
  }
  if (!copiedOk && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(value).catch(() => {});
  }
};

/* --- Route-Specific Granular ACM Permission Constants --- */
const ACM_PERMISSIONS = {
  ROLE_LIST: 'access_control.role.list',
  ROLE_CREATE: 'access_control.role.create',
  ROLE_UPDATE: 'access_control.role.update',
  ROLE_CLONE: 'access_control.role.clone',
  ROLE_DELETE: 'access_control.role.delete',
  ROLE_PERMISSIONS_LIST: 'access_control.role.permissions.list',
  ROLE_PERMISSION_ASSIGN: 'access_control.role.permission.assign',
  ROLE_PERMISSION_REMOVE: 'access_control.role.permission.remove',
  USER_ROLE_READ: 'access_control.user_role.read',
  USER_ROLE_ASSIGN: 'access_control.user_role.assign',
  USER_ROLE_REMOVE: 'access_control.user_role.remove',
  ROLE_USERS_LIST: 'access_control.role.users.list',
  PERMISSION_LIST: 'access_control.permission.list',
  PERMISSION_READ: 'access_control.permission.read',
  PERMISSION_ROLES_LIST: 'access_control.permission.roles.list',
  SERVICE_LIST: 'access_control.service.list',
};

/* --- Isolated Plug-in Slot for Future All-Authenticated-Users Endpoint --- */
const allAuthenticatedUsersSlot = {
  isConfigured: false,
  getUsers: () => [],
};

const CURRENT_USER_ID = 'f9000001-12ab-4c34-9d56-000000000001';
const CURRENT_USER_EMAIL = 'admin@company.com';
const VIEWER_USER_ID = 'f9000001-12ab-4c34-9d56-000000000004';
const VIEWER_USER_EMAIL = 'viewer@company.com';
const BASIC_USER_ID = 'f9000001-12ab-4c34-9d56-000000000005';
const BASIC_USER_EMAIL = 'member@company.com';

/* Preview login identities mapped to real permission scopes (no fabricated UserRoleRead fields) */
const PREVIEW_ACCOUNTS = [
  {
    id: CURRENT_USER_ID,
    email: CURRENT_USER_EMAIL,
    label: 'Admin',
    hint: 'Full Access Control Console',
  },
  {
    id: VIEWER_USER_ID,
    email: VIEWER_USER_EMAIL,
    label: 'Read-Only User',
    hint: 'User Panel · Permissions View',
  },
  {
    id: BASIC_USER_ID,
    email: BASIC_USER_EMAIL,
    label: 'Basic User',
    hint: 'User Panel · Signed-In State',
  },
];

/* Modular data-source adapter for the User Panel.
 * Currently resolves from existing PermissionRead/ServiceRead/JWT capabilities;
 * swap fetchSnapshot() to GET /access-control/me/permissions later without UI changes. */
const createUserPermissionsProvider = ({
  capabilities,
  permissions,
  services,
  getPermissionRoles,
}) => ({
  source: 'permission-read-endpoints',
  canListPermissions: Boolean(capabilities.canListPermissions),
  canListServices: Boolean(capabilities.canListServices),
  canListPermissionRoles: Boolean(capabilities.canListPermissionRoles),
  getSnapshot() {
    return {
      permissions: capabilities.canListPermissions ? permissions : [],
      services: capabilities.canListServices ? services : [],
    };
  },
  getGrantingRoles(permissionId) {
    if (!capabilities.canListPermissionRoles) return null;
    return getPermissionRoles(permissionId);
  },
});

const SVC_ACM_ID = 'a1000001-0000-4000-8000-000000000001';
const SVC_TMS_ID = 'a1000001-0000-4000-8000-000000000002';

const INITIAL_SERVICES = [
  {
    id: SVC_ACM_ID,
    identifier: 'access_control',
    name: 'Access Control Module',
    description: 'Core RBAC authorization service',
    permission_config_path: '/opt/acm/permissions/acm_permissions.py',
    is_active: true,
    deleted_at: null,
  },
  {
    id: SVC_TMS_ID,
    identifier: 'tms',
    name: 'Task Management System',
    description: 'TMS authorization service',
    permission_config_path: '/opt/acm/permissions/tms.py',
    is_active: true,
    deleted_at: null,
  },
];

/* 22 Granular ACM Permissions + TMS Sample Permissions for Live Interactive Preview */
const ACM_PERM_DEFS = [
  ['b2000001-0000-4000-8000-000000000001', 'access_control.role.list', 'List active roles'],
  ['b2000001-0000-4000-8000-000000000002', 'access_control.role.create', 'Create an active role'],
  ['b2000001-0000-4000-8000-000000000003', 'access_control.role.update', 'Update role metadata'],
  ['b2000001-0000-4000-8000-000000000004', 'access_control.role.clone', 'Clone a role and copy its permission assignments'],
  ['b2000001-0000-4000-8000-000000000005', 'access_control.role.delete', 'Soft-delete an unassigned role'],
  ['b2000001-0000-4000-8000-000000000006', 'access_control.role.permissions.list', 'List permissions assigned to a role'],
  ['b2000001-0000-4000-8000-000000000007', 'access_control.role.permission.assign', 'Assign an active permission to a role'],
  ['b2000001-0000-4000-8000-000000000008', 'access_control.role.permission.remove', 'Remove a permission assignment from a role'],
  ['b2000001-0000-4000-8000-000000000009', 'access_control.user_role.read', 'Read a user role assignment'],
  ['b2000001-0000-4000-8000-000000000010', 'access_control.user_role.assign', 'Assign or replace a user active role'],
  ['b2000001-0000-4000-8000-000000000011', 'access_control.user_role.remove', 'Remove a user role assignment'],
  ['b2000001-0000-4000-8000-000000000012', 'access_control.role.users.list', 'List user assignments for an active role'],
  ['b2000001-0000-4000-8000-000000000013', 'access_control.permission.list', 'List synchronized permissions'],
  ['b2000001-0000-4000-8000-000000000014', 'access_control.permission.read', 'Read a single permission definition'],
  ['b2000001-0000-4000-8000-000000000015', 'access_control.permission.roles.list', 'List roles containing a permission'],
  ['b2000001-0000-4000-8000-000000000016', 'access_control.service.list', 'List active services'],
  ['b2000001-0000-4000-8000-000000000017', 'access_control.service.read', 'Read an active service definition'],
  ['b2000001-0000-4000-8000-000000000018', 'access_control.service.register', 'Register or reactivate a service'],
  ['b2000001-0000-4000-8000-000000000019', 'access_control.service.update', 'Update service metadata and config path'],
  ['b2000001-0000-4000-8000-000000000020', 'access_control.service.activate', 'Activate or deactivate a service'],
  ['b2000001-0000-4000-8000-000000000021', 'access_control.service.permissions.list', 'List permissions owned by a service'],
  ['b2000001-0000-4000-8000-000000000022', 'access_control.service.synchronize', 'Synchronize permissions from service configuration'],
];

const TMS_PERM_IDS = {
  readTask: 'b2000002-0000-4000-8000-000000000001',
  writeTask: 'b2000002-0000-4000-8000-000000000002',
  readReport: 'b2000002-0000-4000-8000-000000000003',
  legacyExport: 'b2000002-0000-4000-8000-000000000004',
};

const INITIAL_PERMISSIONS = [
  ...ACM_PERM_DEFS.map(([id, name, description]) => ({
    id,
    name,
    description,
    service_id: SVC_ACM_ID,
    is_active: true,
    metadata_json: null,
  })),
  {
    id: TMS_PERM_IDS.readTask,
    name: 'tms.read.task',
    description: 'Read tasks',
    service_id: SVC_TMS_ID,
    is_active: true,
    metadata_json: null,
  },
  {
    id: TMS_PERM_IDS.writeTask,
    name: 'tms.write.task',
    description: 'Create and update tasks',
    service_id: SVC_TMS_ID,
    is_active: true,
    metadata_json: { scope: 'project' },
  },
  {
    id: TMS_PERM_IDS.readReport,
    name: 'tms.read.report',
    description: 'Read task management reports',
    service_id: SVC_TMS_ID,
    is_active: true,
    metadata_json: null,
  },
  {
    id: TMS_PERM_IDS.legacyExport,
    name: 'tms.export.legacy',
    description: 'Deprecated CSV export permission omitted in latest configuration sync',
    service_id: SVC_TMS_ID,
    is_active: false,
    metadata_json: null,
  },
];

const ROLE_ADMIN_ID = 'c3000001-0000-4000-8000-000000000001';
const ROLE_MANAGER_ID = 'c3000001-0000-4000-8000-000000000002';
const ROLE_VIEWER_ID = 'c3000001-0000-4000-8000-000000000003';
const ROLE_ARCHIVED_ID = 'c3000001-0000-4000-8000-000000000004';
const ROLE_PERM_READER_ID = 'c3000001-0000-4000-8000-000000000005';

const INITIAL_ROLES = [
  {
    id: ROLE_ADMIN_ID,
    name: 'Administrator',
    description: 'System administrator role with full access control permissions',
    is_active: true,
    deleted_at: null,
  },
  {
    id: ROLE_MANAGER_ID,
    name: 'Manager',
    description: 'Management role',
    is_active: true,
    deleted_at: null,
  },
  {
    id: ROLE_VIEWER_ID,
    name: 'Task Viewer',
    description: null,
    is_active: true,
    deleted_at: null,
  },
  {
    id: ROLE_PERM_READER_ID,
    name: 'Permissions Reader',
    description: 'Read-only access to browse synchronized permissions and service metadata',
    is_active: true,
    deleted_at: null,
  },
  {
    id: ROLE_ARCHIVED_ID,
    name: 'Legacy Exporter',
    description: 'Retired export role retained for audit history',
    is_active: false,
    deleted_at: '2026-10-15T14:20:00Z',
  },
];

const INITIAL_ROLE_PERMISSIONS = {
  [ROLE_ADMIN_ID]: [
    ...ACM_PERM_DEFS.map(([id]) => id),
    TMS_PERM_IDS.readTask,
    TMS_PERM_IDS.writeTask,
    TMS_PERM_IDS.readReport,
  ],
  [ROLE_MANAGER_ID]: [
    TMS_PERM_IDS.readTask,
    TMS_PERM_IDS.writeTask,
    TMS_PERM_IDS.readReport,
    TMS_PERM_IDS.legacyExport,
  ],
  [ROLE_VIEWER_ID]: [TMS_PERM_IDS.readTask],
  [ROLE_PERM_READER_ID]: [
    'b2000001-0000-4000-8000-000000000013', // access_control.permission.list
    'b2000001-0000-4000-8000-000000000014', // access_control.permission.read
    'b2000001-0000-4000-8000-000000000016', // access_control.service.list
  ],
  [ROLE_ARCHIVED_ID]: [TMS_PERM_IDS.legacyExport],
};

const INITIAL_USER_ROLES = [
  {
    user_id: CURRENT_USER_ID,
    role_id: ROLE_ADMIN_ID,
    assigned_at: '2026-11-01T09:15:00Z',
  },
  {
    user_id: 'f9000001-12ab-4c34-9d56-000000000002',
    role_id: ROLE_MANAGER_ID,
    assigned_at: '2026-11-02T16:00:00Z',
  },
  {
    user_id: 'f9000001-12ab-4c34-9d56-000000000003',
    role_id: ROLE_MANAGER_ID,
    assigned_at: '2026-11-10T11:30:00Z',
  },
  {
    user_id: VIEWER_USER_ID,
    role_id: ROLE_PERM_READER_ID,
    assigned_at: '2026-11-12T08:45:00Z',
  },
];

/* ============================================================================
 * 2. EXACT MONOCHROME DESIGN TOKENS & GLOBAL STYLES (Dark & Light B&W)
 * Preserved monochrome B&W aesthetic with WCAG AA contrast & 8pt polish.
 * ============================================================================ */

const DesignSystemStyles = () => (
  <style>{`
    :root {
      --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", "Segoe UI", Roboto, sans-serif;
      --font-mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;

      --ease-apple: cubic-bezier(0.2, 0.8, 0.2, 1);

      /* Default Theme: Dark Mode (Pure Black & White Shades) */
      --bg-base: #000000;
      --bg-surface: #111113;
      --bg-elevated: #1B1B1E;
      --bg-hover: #242428;
      --bg-glass: rgba(12, 12, 14, 0.84);
      --border-separator: rgba(255, 255, 255, 0.11);
      --border-strong: rgba(255, 255, 255, 0.26);

      /* WCAG AA verified text hierarchy (>= 4.5:1 on surface) */
      --text-primary: #FFFFFF;
      --text-secondary: #B4B4BC;
      --text-tertiary: #8E8E98;

      /* High-contrast monochrome primary controls in Dark Mode */
      --accent-primary: #FFFFFF;
      --accent-primary-hover: #E4E4E7;
      --accent-primary-fg: #000000;
      --accent-soft: rgba(255, 255, 255, 0.12);
      --focus-ring: #FFFFFF;

      /* Semantic Status Tokens (Dark Monochrome-Harmonized High Contrast) */
      --status-success: #F4F4F5;
      --status-success-bg: rgba(255, 255, 255, 0.10);
      --status-success-border: rgba(255, 255, 255, 0.26);

      --status-warning: #E4E4E7;
      --status-warning-bg: rgba(255, 255, 255, 0.08);
      --status-warning-border: rgba(255, 255, 255, 0.24);

      --status-danger: #FFFFFF;
      --status-danger-bg: rgba(255, 255, 255, 0.10);
      --status-danger-border: rgba(255, 255, 255, 0.36);

      /* Toggle Switch (Dark: Pure White Track / Black Knob) */
      --toggle-off-bg: #2C2C30;
      --toggle-on-bg: #FFFFFF;
      --toggle-thumb-off: #A1A1AA;
      --toggle-thumb-on: #000000;

      /* Shadows */
      --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.55);
      --shadow-float: 0 16px 40px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255, 255, 255, 0.14);
    }

    [data-theme="light"] {
      /* Light Mode: Strict Monochrome White & Black Shades */
      --bg-base: #F4F4F5;
      --bg-surface: #FFFFFF;
      --bg-elevated: #EFEFF1;
      --bg-hover: #E6E6EA;
      --bg-glass: rgba(255, 255, 255, 0.88);
      --border-separator: rgba(0, 0, 0, 0.09);
      --border-strong: rgba(0, 0, 0, 0.26);

      /* WCAG AA verified text hierarchy (>= 4.5:1 on surface) */
      --text-primary: #09090B;
      --text-secondary: #48484F;
      --text-tertiary: #63636B;

      /* High-contrast monochrome primary controls in Light Mode */
      --accent-primary: #09090B;
      --accent-primary-hover: #27272A;
      --accent-primary-fg: #FFFFFF;
      --accent-soft: rgba(0, 0, 0, 0.08);
      --focus-ring: #09090B;

      /* Semantic Status Tokens (Light Monochrome-Harmonized High Contrast) */
      --status-success: #09090B;
      --status-success-bg: rgba(0, 0, 0, 0.07);
      --status-success-border: rgba(0, 0, 0, 0.22);

      --status-warning: #18181B;
      --status-warning-bg: rgba(0, 0, 0, 0.05);
      --status-warning-border: rgba(0, 0, 0, 0.22);

      --status-danger: #000000;
      --status-danger-bg: rgba(0, 0, 0, 0.08);
      --status-danger-border: rgba(0, 0, 0, 0.42);

      /* Toggle Switch (Light: Pure Black Track / White Knob) */
      --toggle-off-bg: #D4D4D8;
      --toggle-on-bg: #09090B;
      --toggle-thumb-off: #FFFFFF;
      --toggle-thumb-on: #FFFFFF;

      --shadow-card: 0 1px 2px rgba(0, 0, 0, 0.04), 0 1px 3px rgba(0, 0, 0, 0.03);
      --shadow-float: 0 14px 36px rgba(0, 0, 0, 0.14), 0 0 0 1px rgba(0, 0, 0, 0.12);
    }

    * {
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      margin: 0;
      padding: 0;
      font-family: var(--font-sans);
      background-color: var(--bg-base);
      color: var(--text-primary);
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      overflow-x: clip;
    }

    .tabular-nums {
      font-variant-numeric: tabular-nums;
    }

    .font-mono-code {
      font-family: var(--font-mono);
    }

    .wrap-anywhere {
      overflow-wrap: anywhere;
    }

    /* WCAG 2.2 SC 2.4.11 & 2.4.13 Focus Visibility */
    :focus-visible {
      outline: 2px solid var(--focus-ring);
      outline-offset: 2px;
      scroll-margin-top: 80px;
      scroll-margin-bottom: 88px;
    }

    .glass-chrome {
      background-color: var(--bg-glass);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
    }

    /* Standardized Interactive States (Default, Hover, Active, Disabled) */
    .pressable {
      transition:
        transform 140ms var(--ease-apple),
        background-color 140ms var(--ease-apple),
        border-color 140ms var(--ease-apple),
        color 140ms var(--ease-apple),
        opacity 140ms var(--ease-apple);
    }
    .pressable:active:not(:disabled) {
      transform: scale(0.98);
    }

    .btn-primary {
      background-color: var(--accent-primary);
      color: var(--accent-primary-fg);
      border: 1px solid transparent;
    }
    .btn-primary:hover:not(:disabled) {
      background-color: var(--accent-primary-hover);
    }

    .btn-secondary {
      background-color: var(--bg-surface);
      color: var(--text-primary);
      border: 1px solid var(--border-separator);
    }
    .btn-secondary:hover:not(:disabled) {
      background-color: var(--bg-hover);
      border-color: var(--border-strong);
    }

    .btn-subtle {
      background-color: var(--bg-elevated);
      color: var(--text-primary);
      border: 1px solid var(--border-separator);
    }
    .btn-subtle:hover:not(:disabled) {
      background-color: var(--bg-hover);
      border-color: var(--border-strong);
    }

    .btn-ghost {
      background-color: transparent;
      color: var(--text-secondary);
      border: 1px solid transparent;
    }
    .btn-ghost:hover:not(:disabled) {
      background-color: var(--bg-hover);
      color: var(--text-primary);
    }

    .btn-danger {
      background-color: var(--status-danger-bg);
      color: var(--status-danger);
      border: 1px solid var(--status-danger-border);
    }
    .btn-danger:hover:not(:disabled) {
      background-color: var(--accent-primary);
      color: var(--accent-primary-fg);
      border-color: var(--accent-primary);
    }

    .input-control {
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-separator);
      color: var(--text-primary);
      transition: border-color 140ms var(--ease-apple), background-color 140ms var(--ease-apple);
    }
    .input-control:hover:not(:disabled) {
      border-color: var(--border-strong);
    }
    .input-control:focus {
      border-color: var(--focus-ring);
      background-color: var(--bg-surface);
    }

    /* Remove native select chevron so our custom Lucide icon sits cleanly inside rounded corners */
    .select-control {
      appearance: none;
      -webkit-appearance: none;
      -moz-appearance: none;
      background-image: none;
    }
    .select-control::-ms-expand {
      display: none;
    }

    .card-clickable {
      transition: background-color 140ms var(--ease-apple), border-color 140ms var(--ease-apple), transform 140ms var(--ease-apple);
    }
    .card-clickable:hover {
      border-color: var(--border-strong) !important;
      background-color: var(--bg-elevated) !important;
    }

    .table-row-hover {
      transition: background-color 120ms var(--ease-apple);
    }
    .table-row-hover:hover {
      background-color: var(--bg-hover);
    }

    .safe-top {
      padding-top: env(safe-area-inset-top, 0px);
    }
    .safe-bottom {
      padding-bottom: env(safe-area-inset-bottom, 0px);
    }

    @keyframes sheetSlideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .animate-sheet {
      animation: sheetSlideUp 220ms var(--ease-apple) forwards;
    }
    .animate-fade {
      animation: fadeIn 160ms var(--ease-apple) forwards;
    }

    @media (prefers-reduced-motion: reduce) {
      .animate-sheet, .animate-fade, .pressable, .card-clickable, .table-row-hover {
        animation: none !important;
        transition: opacity 100ms linear !important;
      }
    }

    ::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    ::-webkit-scrollbar-track {
      background: transparent;
    }
    ::-webkit-scrollbar-thumb {
      background: var(--border-strong);
      border-radius: 9999px;
    }
  `}</style>
);

/* ============================================================================
 * 3. REUSABLE APPLE HIG PRIMITIVES (8pt Grid + 5-Tier Type + Unified Icons)
 * ============================================================================ */

const PageHeader = ({ title, badge, description, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
    <div className="min-w-0">
      <div className="flex items-center gap-3 flex-wrap">
        <h1
          className="text-2xl sm:text-[28px] font-semibold leading-[1.25] tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          {title}
        </h1>
        {badge}
      </div>
      {description && (
        <p
          className="text-sm leading-normal mt-2 max-w-[65ch]"
          style={{ color: 'var(--text-secondary)' }}
        >
          {description}
        </p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

const SkeletonTable = ({ rows = 5 }) => (
  <div
    className="rounded-2xl border overflow-hidden"
    style={{
      backgroundColor: 'var(--bg-surface)',
      borderColor: 'var(--border-separator)',
    }}
    aria-busy="true"
    aria-label="Loading content"
  >
    <div
      className="h-10 px-4 flex items-center gap-4 border-b"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-separator)',
      }}
    >
      <div className="h-3 w-24 rounded-full animate-pulse" style={{ backgroundColor: 'var(--border-strong)' }} />
      <div className="h-3 w-48 rounded-full animate-pulse" style={{ backgroundColor: 'var(--border-strong)' }} />
      <div className="ml-auto h-3 w-16 rounded-full animate-pulse" style={{ backgroundColor: 'var(--border-strong)' }} />
    </div>
    <div className="divide-y" style={{ borderColor: 'var(--border-separator)' }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-4 py-4 flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-0">
            <div className="h-4 w-44 max-w-[60%] rounded animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
            <div className="h-3 w-72 max-w-[85%] rounded animate-pulse" style={{ backgroundColor: 'var(--bg-elevated)' }} />
          </div>
          <div className="h-6 w-16 rounded-full animate-pulse shrink-0" style={{ backgroundColor: 'var(--bg-elevated)' }} />
          <div className="h-8 w-20 rounded-lg animate-pulse shrink-0" style={{ backgroundColor: 'var(--bg-elevated)' }} />
        </div>
      ))}
    </div>
  </div>
);

const ToggleSwitch = ({ checked, onChange, disabled = false, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={(e) => {
      e.stopPropagation();
      if (!disabled) onChange(!checked);
    }}
    className="relative inline-flex items-center justify-center min-w-[44px] min-h-[44px] -my-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
  >
    <span
      className="relative inline-flex items-center w-[44px] h-[24px] rounded-full transition-colors duration-150 border"
      style={{
        backgroundColor: checked ? 'var(--toggle-on-bg)' : 'var(--toggle-off-bg)',
        borderColor: checked ? 'transparent' : 'var(--border-separator)',
      }}
    >
      <span
        className="inline-block w-[18px] h-[18px] rounded-full shadow-sm transition-transform duration-150"
        style={{
          backgroundColor: checked ? 'var(--toggle-thumb-on)' : 'var(--toggle-thumb-off)',
          transform: checked ? 'translateX(22px)' : 'translateX(2px)',
        }}
      />
    </span>
  </button>
);

const StatusBadge = ({ variant = 'neutral', icon: Icon, dot = false, children, className = '' }) => {
  const styles = {
    neutral: {
      bg: 'var(--bg-elevated)',
      color: 'var(--text-secondary)',
      border: 'var(--border-separator)',
      borderStyle: 'solid',
    },
    accent: {
      bg: 'var(--accent-soft)',
      color: 'var(--text-primary)',
      border: 'var(--border-strong)',
      borderStyle: 'solid',
    },
    success: {
      bg: 'var(--status-success-bg)',
      color: 'var(--status-success)',
      border: 'var(--status-success-border)',
      borderStyle: 'solid',
    },
    warning: {
      bg: 'var(--status-warning-bg)',
      color: 'var(--status-warning)',
      border: 'var(--status-warning-border)',
      borderStyle: 'solid',
    },
    danger: {
      bg: 'var(--status-danger-bg)',
      color: 'var(--status-danger)',
      border: 'var(--status-danger-border)',
      borderStyle: 'dashed',
    },
  };
  const s = styles[variant] || styles.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium leading-4 border whitespace-nowrap max-w-full ${className}`}
      style={{
        backgroundColor: s.bg,
        color: s.color,
        borderColor: s.border,
        borderStyle: s.borderStyle,
      }}
    >
      {dot && (
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{
            backgroundColor: variant === 'danger' ? 'transparent' : 'currentColor',
            border: variant === 'danger' ? '1.5px solid currentColor' : 'none',
          }}
          aria-hidden="true"
        />
      )}
      {!dot && Icon && <Icon className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />}
      <span className="truncate">{children}</span>
    </span>
  );
};

const SegmentedControl = ({ options, value, onChange, ariaLabel = 'Filter selector' }) => (
  <div
    role="tablist"
    aria-label={ariaLabel}
    className="inline-flex p-1 rounded-xl border w-full sm:w-auto"
    style={{
      backgroundColor: 'var(--bg-elevated)',
      borderColor: 'var(--border-separator)',
    }}
  >
    {options.map((opt) => {
      const isActive = opt.value === value;
      return (
        <button
          key={opt.value}
          role="tab"
          type="button"
          aria-selected={isActive}
          onClick={() => onChange(opt.value)}
          className="pressable flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 min-h-[40px] sm:min-h-[32px] px-4 rounded-lg text-sm font-medium transition-all cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
            color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
            boxShadow: isActive ? 'var(--shadow-card)' : 'none',
            border: isActive ? '1px solid var(--border-separator)' : '1px solid transparent',
          }}
        >
          <span>{opt.label}</span>
          {typeof opt.count === 'number' && (
            <span
              className="tabular-nums text-xs px-1.5 py-0.5 rounded-full font-medium"
              style={{
                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)',
              }}
            >
              {opt.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

const CopyChip = ({ value, displayValue, onCopy, label = 'Copy value' }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e) => {
    e.stopPropagation();
    copyToClipboard(value);
    setCopied(true);
    if (onCopy) onCopy(value);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${value}`}
      aria-label={label}
      className="pressable btn-subtle inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-mono-code cursor-pointer max-w-full min-w-0"
    >
      <span className="truncate">{displayValue || value}</span>
      {copied ? (
        <Check className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
      ) : (
        <Copy className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} style={{ color: 'var(--text-tertiary)' }} aria-hidden="true" />
      )}
    </button>
  );
};

/* Unified Rounded Select Primitive — keeps chevron comfortably inset from rounded-xl borders */
const Select = ({ className = '', selectClassName = '', style, children, ...props }) => (
  <div className={`relative min-w-0 ${className}`}>
    <select
      {...props}
      className={`input-control select-control w-full min-h-[44px] sm:h-10 pl-3.5 pr-10 rounded-xl text-[16px] sm:text-sm cursor-pointer truncate disabled:opacity-50 disabled:cursor-not-allowed ${selectClassName}`}
      style={style}
    >
      {children}
    </select>
    <ChevronDown
      className="w-4 h-4 shrink-0 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
      strokeWidth={ICON_STROKE}
      style={{ color: 'var(--text-secondary)' }}
      aria-hidden="true"
    />
  </div>
);

const ResponsiveModal = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = '600px',
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 animate-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[4px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="animate-sheet relative z-10 w-full flex flex-col max-h-[92dvh] sm:max-h-[86dvh] rounded-t-2xl sm:rounded-2xl border overflow-hidden"
        style={{
          maxWidth,
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        <div className="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
          <div
            className="w-9 h-1 rounded-full"
            style={{ backgroundColor: 'var(--border-strong)' }}
          />
        </div>

        <div
          className="flex items-start justify-between gap-4 px-4 sm:px-6 py-4 border-b shrink-0"
          style={{ borderColor: 'var(--border-separator)' }}
        >
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="text-lg font-semibold leading-[1.3] tracking-tight wrap-anywhere"
              style={{ color: 'var(--text-primary)' }}
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm leading-normal mt-1 max-w-[60ch]" style={{ color: 'var(--text-secondary)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="pressable btn-subtle flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] -mr-2 -mt-1 rounded-full cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-4 sm:px-6 py-4 sm:py-6 flex-1">{children}</div>

        {footer && (
          <div
            className="px-4 sm:px-6 py-4 border-t shrink-0 safe-bottom"
            style={{
              borderColor: 'var(--border-separator)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

const ConfirmActionModal = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  consequences = [],
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  confirmDisabled = false,
  typeToConfirm = '',
}) => {
  const [typedValue, setTypedValue] = useState('');

  useEffect(() => {
    if (open) setTypedValue('');
  }, [open]);

  const requiresTyping = Boolean(typeToConfirm);
  const typingMismatch = requiresTyping && typedValue.trim() !== typeToConfirm;
  const isDisabled = confirmDisabled || typingMismatch;

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={title}
      maxWidth="480px"
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => {
              if (isDisabled) return;
              onConfirm();
              onClose();
            }}
            className={`pressable min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              destructive ? 'btn-danger' : 'btn-primary'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: destructive ? 'var(--status-danger-bg)' : 'var(--bg-elevated)',
              borderColor: destructive ? 'var(--status-danger-border)' : 'var(--border-separator)',
              color: destructive ? 'var(--status-danger)' : 'var(--text-primary)',
            }}
          >
            <AlertTriangle className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
          </div>
          <p className="text-sm leading-normal pt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {description}
          </p>
        </div>

        {consequences.length > 0 && (
          <ul
            className="rounded-xl p-4 space-y-2 text-sm leading-normal list-disc pl-8"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            {consequences.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        )}

        {requiresTyping && (
          <div
            className="rounded-xl border p-4 space-y-2"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              borderColor: 'var(--status-danger-border)',
            }}
          >
            <label
              htmlFor="confirm-type-input"
              className="block text-xs font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Type <strong className="font-semibold">{typeToConfirm}</strong> to confirm
            </label>
            <input
              id="confirm-type-input"
              type="text"
              value={typedValue}
              onChange={(e) => setTypedValue(e.target.value)}
              placeholder={typeToConfirm}
              disabled={confirmDisabled}
              autoComplete="off"
              className="input-control w-full min-h-[44px] sm:h-10 px-3 rounded-xl text-[16px] sm:text-sm disabled:opacity-50"
            />
          </div>
        )}
      </div>
    </ResponsiveModal>
  );
};

const EmptyState = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div
    className="rounded-2xl border px-6 py-12 flex flex-col items-center text-center"
    style={{
      backgroundColor: 'var(--bg-surface)',
      borderColor: 'var(--border-separator)',
    }}
  >
    <div
      className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        color: 'var(--text-secondary)',
      }}
    >
      <Icon className="w-6 h-6 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
    </div>
    <h3 className="text-base font-semibold leading-[1.4]" style={{ color: 'var(--text-primary)' }}>
      {title}
    </h3>
    <p
      className="text-sm leading-normal mt-2 max-w-[48ch]"
      style={{ color: 'var(--text-secondary)' }}
    >
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="pressable btn-secondary mt-6 min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

/* ============================================================================
 * 4. PAGE 0: `/` — ADMINISTRATOR SIGN IN (`Login`)
 * ============================================================================ */

const LoginPage = ({ onSignIn, theme, onToggleTheme }) => {
  const [email, setEmail] = useState(CURRENT_USER_EMAIL);
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (!password) {
      nextErrors.password = 'Password is required';
    } else if (password.length > 128) {
      nextErrors.password = 'Password must be 128 characters or fewer';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsPending(true);
    setTimeout(() => {
      setIsPending(false);
      const matchedAccount = PREVIEW_ACCOUNTS.find(
        (acc) => acc.email.toLowerCase() === trimmedEmail.toLowerCase()
      );
      onSignIn({
        id: matchedAccount ? matchedAccount.id : BASIC_USER_ID,
        email: trimmedEmail,
      });
    }, 300);
  };

  return (
    <div
      data-theme={theme}
      className="min-h-[100dvh] flex flex-col"
      style={{
        backgroundColor: 'var(--bg-base)',
        color: 'var(--text-primary)',
      }}
    >
      <DesignSystemStyles />

      <header
        className="h-16 px-4 sm:px-6 lg:px-8 border-b flex items-center justify-between"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            <Shield className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
          </div>
          <span className="text-base font-semibold tracking-tight truncate">Precision Access</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="pressable btn-subtle inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl cursor-pointer shrink-0"
        >
          {theme === 'dark' ? (
            <Sun className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
          ) : (
            <Moon className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
          )}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div
          className="w-full max-w-[440px] rounded-2xl border p-6 sm:p-8 space-y-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-separator)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="space-y-2">
            <StatusBadge variant="accent">Administrator Sign In</StatusBadge>
            <h1 className="text-2xl font-semibold leading-[1.25] tracking-tight pt-1">
              Access Control Console
            </h1>
            <p className="text-sm leading-normal" style={{ color: 'var(--text-secondary)' }}>
              Sign in with your Auth credentials to manage roles, user role assignments, and the
              permissions catalog.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="login-email"
                className="block text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Email <span style={{ color: 'var(--text-tertiary)' }}>*</span>
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, email: '' }));
                }}
                placeholder="admin@company.com"
                className="input-control w-full min-h-[44px] sm:h-10 px-3 rounded-xl text-[16px] sm:text-sm"
                style={{
                  borderColor: errors.email ? 'var(--status-danger-border)' : undefined,
                }}
              />
              {errors.email && (
                <p className="text-xs font-medium" style={{ color: 'var(--status-danger)' }}>
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="login-password"
                className="block text-xs font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                Password <span style={{ color: 'var(--text-tertiary)' }}>*</span>
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  placeholder="Enter your password"
                  className="input-control w-full min-h-[44px] sm:h-10 pl-3 pr-11 rounded-xl text-[16px] sm:text-sm"
                  style={{
                    borderColor: errors.password ? 'var(--status-danger-border)' : undefined,
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="btn-ghost absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs font-medium" style={{ color: 'var(--status-danger)' }}>
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="pressable btn-primary w-full min-h-[44px] sm:h-10 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {isPending ? 'Signing In…' : 'Sign In'}
            </button>
          </form>

          {/* Subtle Account Switcher for Previewing Admin vs. Non-Admin User Panel Flows */}
          <div className="pt-4 border-t space-y-2" style={{ borderColor: 'var(--border-separator)' }}>
            <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
              Quick Sign-In Profiles
            </p>
            <div className="grid grid-cols-3 gap-2">
              {PREVIEW_ACCOUNTS.map((acc) => {
                const isSelected = email.trim().toLowerCase() === acc.email.toLowerCase();
                return (
                  <button
                    key={acc.id}
                    type="button"
                    title={`${acc.email} — ${acc.hint}`}
                    onClick={() => {
                      setEmail(acc.email);
                      setErrors({});
                    }}
                    className={`pressable h-8 px-2 rounded-lg text-xs font-medium cursor-pointer truncate ${
                      isSelected ? 'btn-primary' : 'btn-subtle'
                    }`}
                  >
                    {acc.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

/* ============================================================================
 * 5. PAGE 1: `/roles` — ROLES & ROLE CREATION
 * ============================================================================ */

const RolesPage = ({
  roles,
  services,
  getRolePermissions,
  userRoles,
  onCreateRole,
  onUpdateRole,
  onCloneRole,
  onDeleteRole,
  onNavigateAccess,
  onCopy,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('all');

  const [roleForm, setRoleForm] = useState({ open: false, mode: 'create', target: null });
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formErrors, setFormErrors] = useState({});

  const [inspectedRoleId, setInspectedRoleId] = useState(null);
  const [copiedInspectorUuid, setCopiedInspectorUuid] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const activeRoles = useMemo(
    () => roles.filter((r) => r.is_active && r.deleted_at === null),
    [roles]
  );

  const serviceById = useMemo(() => {
    const map = {};
    services.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [services]);

  const roleUsersMap = useMemo(() => {
    const map = {};
    userRoles.forEach((ur) => {
      if (!map[ur.role_id]) map[ur.role_id] = [];
      map[ur.role_id].push(ur);
    });
    return map;
  }, [userRoles]);

  const assignedRolesCount = useMemo(
    () => activeRoles.filter((r) => (roleUsersMap[r.id]?.length || 0) > 0).length,
    [activeRoles, roleUsersMap]
  );
  const unassignedRolesCount = activeRoles.length - assignedRolesCount;
  const totalAssignedUsers = useMemo(
    () => activeRoles.reduce((sum, r) => sum + (roleUsersMap[r.id]?.length || 0), 0),
    [activeRoles, roleUsersMap]
  );

  const filteredRoles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeRoles.filter((r) => {
      const userCount = roleUsersMap[r.id]?.length || 0;
      const matchesAssign =
        assignmentFilter === 'all' ||
        (assignmentFilter === 'with_users' && userCount > 0) ||
        (assignmentFilter === 'unassigned' && userCount === 0);
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q);
      return matchesAssign && matchesSearch;
    });
  }, [activeRoles, roleUsersMap, assignmentFilter, searchQuery]);

  const hasActiveFilters = searchQuery.trim() !== '' || assignmentFilter !== 'all';

  const inspectedRole = useMemo(
    () => roles.find((r) => r.id === inspectedRoleId) || null,
    [roles, inspectedRoleId]
  );

  const openForm = (mode, target = null) => {
    setFormErrors({});
    if (mode === 'create') {
      setFormName('');
      setFormDesc('');
    } else if (mode === 'edit' && target) {
      setFormName(target.name);
      setFormDesc(target.description ?? '');
    } else if (mode === 'clone' && target) {
      setFormName(`${target.name} Copy`.slice(0, 100));
      setFormDesc(target.description ?? '');
    }
    setRoleForm({ open: true, mode, target });
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    const trimmed = formName.trim();
    const errs = {};

    if (!trimmed) {
      errs.name = 'Role name is required.';
    } else if (trimmed.length > 100) {
      errs.name = 'Role name must be 100 characters or fewer.';
    } else if (
      activeRoles.some(
        (r) =>
          r.name.toLowerCase() === trimmed.toLowerCase() &&
          (roleForm.mode !== 'edit' || r.id !== roleForm.target?.id)
      )
    ) {
      errs.name = 'An active role with this name already exists.';
    }

    if (formDesc.length > 500) {
      errs.description = 'Description must be 500 characters or fewer.';
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const normalizedDesc = formDesc.trim() === '' ? null : formDesc.trim();
    if (roleForm.mode === 'create') {
      onCreateRole({ name: trimmed, description: normalizedDesc });
    } else if (roleForm.mode === 'edit' && roleForm.target) {
      onUpdateRole(roleForm.target.id, { name: trimmed, description: normalizedDesc });
    } else if (roleForm.mode === 'clone' && roleForm.target) {
      onCloneRole(roleForm.target.id, { name: trimmed, description: normalizedDesc });
    }
    setRoleForm({ open: false, mode: 'create', target: null });
  };

  return (
    <div className="space-y-6">
      {/* Standardized Header — Single Primary Filled CTA */}
      <PageHeader
        title="Roles & Role Creation"
        description="Create roles, inspect granted permissions and assigned users, or jump directly to access management."
        action={
          <button
            type="button"
            onClick={() => openForm('create')}
            className="pressable btn-primary inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
            <span>Create Role</span>
          </button>
        }
      />

      {/* Summary Metric Cards (4 Cards: 3 Clickable Filters + 1 Count) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Active Roles',
            value: activeRoles.length,
            desc: 'Show all active roles',
            filterKey: 'all',
          },
          {
            label: 'Assigned Roles',
            value: assignedRolesCount,
            desc: 'Roles with 1+ assigned users',
            filterKey: 'with_users',
          },
          {
            label: 'Unassigned Roles',
            value: unassignedRolesCount,
            desc: 'Roles with 0 assigned users',
            filterKey: 'unassigned',
          },
          {
            label: 'Total Assigned Users',
            value: totalAssignedUsers,
            desc: 'Total user-role assignments',
            filterKey: null,
          },
        ].map((card) => {
          const isClickable = card.filterKey !== null;
          const isSelected = isClickable && assignmentFilter === card.filterKey;
          const Tag = isClickable ? 'button' : 'div';
          return (
            <Tag
              key={card.label}
              type={isClickable ? 'button' : undefined}
              onClick={isClickable ? () => setAssignmentFilter(card.filterKey) : undefined}
              className={`rounded-2xl border p-4 text-left min-w-0 ${
                isClickable ? 'pressable card-clickable cursor-pointer' : ''
              }`}
              style={{
                backgroundColor: isSelected ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                borderColor: isSelected ? 'var(--border-strong)' : 'var(--border-separator)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <p className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
                {card.label}
              </p>
              <p
                className="tabular-nums text-2xl font-semibold leading-tight mt-2"
                style={{ color: 'var(--text-primary)' }}
              >
                {card.value}
              </p>
              <p className="text-xs mt-1 truncate" title={card.desc} style={{ color: 'var(--text-tertiary)' }}>
                {card.desc}
              </p>
            </Tag>
          );
        })}
      </div>

      {/* Search & Filter Bar (Normalized 40px Desktop / 44px Mobile Heights) */}
      <div
        className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-end gap-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
        }}
      >
        <div className="flex-1 min-w-0 space-y-2">
          <label
            htmlFor="roles-search"
            className="block text-xs font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Search Roles
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={ICON_STROKE}
              style={{ color: 'var(--text-tertiary)' }}
              aria-hidden="true"
            />
            <input
              id="roles-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by role name, description, or UUID..."
              className="input-control w-full min-h-[44px] sm:h-10 pl-9 pr-3 rounded-xl text-[16px] sm:text-sm"
            />
          </div>
        </div>

        <div className="sm:w-[224px] space-y-2">
          <label
            htmlFor="roles-assignment-filter"
            className="block text-xs font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Assignment Filter
          </label>
          <Select
            id="roles-assignment-filter"
            value={assignmentFilter}
            onChange={(e) => setAssignmentFilter(e.target.value)}
          >
            <option value="all">All Active Roles</option>
            <option value="with_users">Assigned to Users</option>
            <option value="unassigned">Unassigned Roles</option>
          </Select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setAssignmentFilter('all');
            }}
            className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
          >
            Clear
          </button>
        )}
      </div>

      {/* Count Subtitle */}
      {activeRoles.length > 0 && (
        <p className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
          Showing <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>{filteredRoles.length}</strong>{' '}
          of <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>{activeRoles.length}</strong> active
          roles
        </p>
      )}

      {/* Empty States or Directory */}
      {activeRoles.length === 0 ? (
        <EmptyState
          icon={Shield}
          title="No Active Roles Found"
          description="Create your first role to establish access policies across your services."
          actionLabel="Create Role"
          onAction={() => openForm('create')}
        />
      ) : filteredRoles.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No Roles Match Your Filters"
          description="Adjust your search keywords or clear the active assignment filter."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearchQuery('');
            setAssignmentFilter('all');
          }}
        />
      ) : (
        <>
          {/* DESKTOP TABLE — Demoted Row Actions so Header "Create Role" is the Single Primary CTA */}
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
                    className="border-b"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-separator)',
                    }}
                  >
                    <th className="py-3 px-4 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Role
                    </th>
                    <th className="py-3 px-4 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Status
                    </th>
                    <th className="py-3 px-4 text-xs font-medium text-right" style={{ color: 'var(--text-secondary)' }}>
                      Permissions
                    </th>
                    <th className="py-3 px-4 text-xs font-medium text-right" style={{ color: 'var(--text-secondary)' }}>
                      Assigned Users
                    </th>
                    <th className="py-3 px-4 text-xs font-medium text-right" style={{ color: 'var(--text-secondary)' }}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-separator)' }}>
                  {filteredRoles.map((role) => {
                    const permCount = getRolePermissions(role.id).length;
                    const userCount = roleUsersMap[role.id]?.length || 0;
                    const desc = formatOptionalText(role.description);

                    return (
                      <tr key={role.id} className="table-row-hover">
                        <td className="py-4 px-4 max-w-[360px]">
                          <div className="min-w-0">
                            <p
                              className="text-[15px] font-semibold leading-[1.4] truncate"
                              title={role.name}
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {role.name}
                            </p>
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
                                onCopy={onCopy}
                                label={`Copy UUID for ${role.name}`}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 align-top">
                          <StatusBadge variant="success" dot>
                            Active
                          </StatusBadge>
                        </td>
                        <td className="py-4 px-4 text-right align-top">
                          <span className="tabular-nums text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {permCount}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right align-top">
                          <span className="tabular-nums text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {userCount}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right align-top">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setInspectedRoleId(role.id)}
                              className="pressable btn-ghost h-8 px-3 rounded-lg text-xs font-medium cursor-pointer"
                            >
                              Inspect
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigateAccess({ mode: 'roles', roleId: role.id, userId: '' })}
                              className="pressable btn-secondary h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Manage Access
                            </button>
                            <button
                              type="button"
                              onClick={() => openForm('edit', role)}
                              title="Edit Role"
                              aria-label={`Edit ${role.name}`}
                              className="pressable btn-ghost flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openForm('clone', role)}
                              title="Clone Role"
                              aria-label={`Clone ${role.name}`}
                              className="pressable btn-ghost flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer"
                            >
                              <Copy className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(role)}
                              title="Delete Role"
                              aria-label={`Delete ${role.name}`}
                              className="pressable btn-danger flex items-center justify-center w-8 h-8 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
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

          {/* MOBILE CARDS */}
          <div className="md:hidden space-y-4">
            {filteredRoles.map((role) => {
              const permCount = getRolePermissions(role.id).length;
              const userCount = roleUsersMap[role.id]?.length || 0;
              const desc = formatOptionalText(role.description);

              return (
                <div
                  key={role.id}
                  className="rounded-2xl border p-4 space-y-4"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-separator)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3
                        className="text-base font-semibold leading-[1.4] truncate"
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
                          onCopy={onCopy}
                          label={`Copy UUID for ${role.name}`}
                        />
                      </div>
                    </div>
                    <StatusBadge variant="success" dot>
                      Active
                    </StatusBadge>
                  </div>

                  <div
                    className="grid grid-cols-2 gap-4 pt-3 border-t"
                    style={{ borderColor: 'var(--border-separator)' }}
                  >
                    <div>
                      <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                        Permissions
                      </p>
                      <p className="tabular-nums text-base font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                        {permCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                        Assigned Users
                      </p>
                      <p className="tabular-nums text-base font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                        {userCount}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectedRoleId(role.id)}
                      className="pressable btn-subtle flex-1 min-h-[44px] px-3 rounded-xl text-sm font-medium cursor-pointer"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateAccess({ mode: 'roles', roleId: role.id, userId: '' })}
                      className="pressable btn-secondary flex-1 min-h-[44px] px-3 rounded-xl text-sm font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Manage Access
                    </button>
                    <button
                      type="button"
                      onClick={() => openForm('edit', role)}
                      aria-label={`Edit ${role.name}`}
                      className="pressable btn-subtle min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer"
                    >
                      <Edit3 className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openForm('clone', role)}
                      aria-label={`Clone ${role.name}`}
                      className="pressable btn-subtle min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer"
                    >
                      <Copy className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(role)}
                      aria-label={`Delete ${role.name}`}
                      className="pressable btn-danger min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* RoleFormSheet (Create / Edit / Clone) */}
      <ResponsiveModal
        open={roleForm.open}
        onClose={() => setRoleForm({ open: false, mode: 'create', target: null })}
        title={
          roleForm.mode === 'create'
            ? 'Create Role'
            : roleForm.mode === 'edit'
            ? 'Edit Role'
            : 'Clone Role'
        }
        subtitle={
          roleForm.mode === 'create'
            ? 'Define a new active role starting with zero permissions enabled.'
            : roleForm.mode === 'edit'
            ? `Update metadata for "${roleForm.target?.name || ''}".`
            : `Create a new role copying permission assignments from "${roleForm.target?.name || ''}".`
        }
        maxWidth="540px"
        footer={
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => setRoleForm({ open: false, mode: 'create', target: null })}
              className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="role-form-sheet"
              className="pressable btn-primary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
            >
              {roleForm.mode === 'create'
                ? 'Create Role'
                : roleForm.mode === 'edit'
                ? 'Save Changes'
                : 'Clone Role'}
            </button>
          </div>
        }
      >
        <form id="role-form-sheet" onSubmit={handleSubmitForm} noValidate className="space-y-4">
          {roleForm.mode === 'create' && (
            <div
              className="p-4 rounded-xl text-sm leading-normal"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Zero-Permission Default
              </p>
              <p className="mt-1">
                New roles start with 0 permissions enabled. After creating this role, assign
                specific permissions in Users &amp; Access.
              </p>
            </div>
          )}

          {roleForm.mode === 'clone' && roleForm.target && (
            <div
              className="p-4 rounded-xl text-sm leading-normal"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Copying permissions from {roleForm.target.name}
              </p>
              <p className="mt-1">
                All existing permission assignments from the source role will be copied. User
                assignments are not transferred.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="role-name-input" className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                Role Name <span style={{ color: 'var(--text-tertiary)' }}>*</span>
              </label>
              <span className="text-xs tabular-nums" style={{ color: 'var(--text-tertiary)' }}>
                {formName.length}/100
              </span>
            </div>
            <input
              id="role-name-input"
              type="text"
              maxLength={100}
              value={formName}
              onChange={(e) => {
                setFormName(e.target.value);
                setFormErrors((p) => ({ ...p, name: '' }));
              }}
              placeholder="e.g., Operations Manager"
              className="input-control w-full min-h-[44px] sm:h-10 px-3 rounded-xl text-[16px] sm:text-sm"
              style={{
                borderColor: formErrors.name ? 'var(--status-danger-border)' : undefined,
              }}
            />
            {formErrors.name ? (
              <p className="text-xs font-medium" style={{ color: 'var(--status-danger)' }}>
                {formErrors.name}
              </p>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                1–100 characters after trimming leading and trailing whitespace.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="role-desc-input" className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                Description <span style={{ color: 'var(--text-tertiary)' }}>(optional)</span>
              </label>
              <span className="text-xs tabular-nums" style={{ color: 'var(--text-tertiary)' }}>
                {formDesc.length}/500
              </span>
            </div>
            <textarea
              id="role-desc-input"
              rows={3}
              maxLength={500}
              value={formDesc}
              onChange={(e) => {
                setFormDesc(e.target.value);
                setFormErrors((p) => ({ ...p, description: '' }));
              }}
              placeholder="Describe responsibilities and intended scope..."
              className="input-control w-full p-3 rounded-xl text-[16px] sm:text-sm resize-none"
              style={{
                borderColor: formErrors.description ? 'var(--status-danger-border)' : undefined,
              }}
            />
            {formErrors.description ? (
              <p className="text-xs font-medium" style={{ color: 'var(--status-danger)' }}>
                {formErrors.description}
              </p>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                {roleForm.mode === 'edit'
                  ? 'Leave blank to clear the existing description on save.'
                  : 'Optional summary up to 500 characters.'}
              </p>
            )}
          </div>
        </form>
      </ResponsiveModal>

      {/* RoleInspectorSheet */}
      <ResponsiveModal
        open={!!inspectedRole}
        onClose={() => setInspectedRoleId(null)}
        title={inspectedRole?.name || ''}
        subtitle={formatOptionalText(inspectedRole?.description)}
        maxWidth="620px"
        footer={
          inspectedRole && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = inspectedRole;
                    setInspectedRoleId(null);
                    openForm('edit', target);
                  }}
                  className="pressable btn-secondary min-h-[44px] sm:h-10 px-3 rounded-xl text-sm font-medium cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = inspectedRole;
                    setInspectedRoleId(null);
                    openForm('clone', target);
                  }}
                  className="pressable btn-secondary min-h-[44px] sm:h-10 px-3 rounded-xl text-sm font-medium cursor-pointer"
                >
                  Clone
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = inspectedRole;
                    setInspectedRoleId(null);
                    setDeleteTarget(target);
                  }}
                  className="pressable btn-danger min-h-[44px] sm:h-10 px-3 rounded-xl text-sm font-medium cursor-pointer"
                >
                  Delete
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const rid = inspectedRole.id;
                  setInspectedRoleId(null);
                  onNavigateAccess({ mode: 'roles', roleId: rid, userId: '' });
                }}
                className="pressable btn-primary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Edit Access Permissions
              </button>
            </div>
          )
        }
      >
        {inspectedRole && (() => {
          const grantedPerms = getRolePermissions(inspectedRole.id);
          const assignedUsers = roleUsersMap[inspectedRole.id] || [];

          return (
            <div className="space-y-6">
              {/* Identity Card */}
              <div
                className="rounded-xl p-4 space-y-3"
                style={{ backgroundColor: 'var(--bg-elevated)' }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge variant={inspectedRole.is_active ? 'success' : 'danger'} dot>
                    {inspectedRole.is_active ? 'Active' : 'Inactive'}
                  </StatusBadge>
                  <StatusBadge variant="neutral">
                    <span className="tabular-nums">{grantedPerms.length}</span> Permission(s)
                  </StatusBadge>
                  <StatusBadge variant="neutral">
                    <span className="tabular-nums">{assignedUsers.length}</span> User(s)
                  </StatusBadge>
                </div>

                <div
                  className="flex items-center justify-between gap-3 pt-3 border-t"
                  style={{ borderColor: 'var(--border-separator)' }}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                      Role UUID
                    </p>
                    <p className="text-xs font-mono-code truncate mt-1" title={inspectedRole.id} style={{ color: 'var(--text-primary)' }}>
                      {inspectedRole.id}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      copyToClipboard(inspectedRole.id);
                      setCopiedInspectorUuid(true);
                      if (onCopy) onCopy(inspectedRole.id);
                      setTimeout(() => setCopiedInspectorUuid(false), 1600);
                    }}
                    className="pressable btn-secondary inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                  >
                    {copiedInspectorUuid ? (
                      <Check className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    ) : (
                      <Copy className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    )}
                    <span>{copiedInspectorUuid ? 'Copied' : 'Copy UUID'}</span>
                  </button>
                </div>
              </div>

              {/* Granted Permissions */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Granted Permissions
                  </h4>
                  <span className="text-xs tabular-nums" style={{ color: 'var(--text-tertiary)' }}>
                    {grantedPerms.length} total
                  </span>
                </div>
                {grantedPerms.length === 0 ? (
                  <p
                    className="text-sm leading-normal p-4 rounded-xl"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    This role currently has 0 granted permissions. Use &ldquo;Edit Access
                    Permissions&rdquo; to assign capabilities.
                  </p>
                ) : (
                  <div
                    className="rounded-xl border divide-y overflow-hidden"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-separator)',
                    }}
                  >
                    {grantedPerms.map((p) => {
                      const svc = serviceById[p.service_id];
                      const desc = formatOptionalText(p.description);
                      return (
                        <div
                          key={p.id}
                          className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold font-mono-code wrap-anywhere" style={{ color: 'var(--text-primary)' }}>
                              {p.name}
                            </p>
                            <p className="text-xs mt-1 line-clamp-2" title={desc} style={{ color: 'var(--text-secondary)' }}>
                              {desc}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap shrink-0">
                            {svc && <StatusBadge variant="neutral">{svc.name}</StatusBadge>}
                            <StatusBadge variant={p.is_active ? 'success' : 'danger'} dot>
                              {p.is_active ? 'Active' : 'Inactive'}
                            </StatusBadge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Assigned Users */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Assigned Users
                  </h4>
                  <span className="text-xs tabular-nums" style={{ color: 'var(--text-tertiary)' }}>
                    {assignedUsers.length} assigned
                  </span>
                </div>
                {assignedUsers.length === 0 ? (
                  <p
                    className="text-sm p-4 rounded-xl"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    No users are currently assigned to this role.
                  </p>
                ) : (
                  <div
                    className="rounded-xl border divide-y overflow-hidden"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-separator)',
                    }}
                  >
                    {assignedUsers.map((assignment) => (
                      <div
                        key={assignment.user_id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p
                            className="text-xs font-mono-code truncate"
                            title={assignment.user_id}
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {assignment.user_id}
                          </p>
                          <p
                            className="text-xs tabular-nums mt-1"
                            title={assignment.assigned_at}
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            Assigned {formatIsoTimestamp(assignment.assigned_at)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedRoleId(null);
                            onNavigateAccess({ mode: 'users', roleId: '', userId: assignment.user_id });
                          }}
                          className="pressable btn-secondary inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                        >
                          <span>Manage User</span>
                          <ArrowUpRight className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </ResponsiveModal>

      {/* ConfirmActionModal — Delete Role */}
      <ConfirmActionModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteRole(deleteTarget.id);
        }}
        title={`Delete Role "${deleteTarget?.name || ''}"?`}
        description="Soft-deleting this role removes it from active access management directories. Deletion is rejected while any user is assigned to the role."
        consequences={
          deleteTarget
            ? [
                (roleUsersMap[deleteTarget.id]?.length || 0) > 0 ? (
                  <span>
                    {roleUsersMap[deleteTarget.id].length} user(s) are currently assigned to this
                    role and must be unassigned before deletion.{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(null);
                        onNavigateAccess({ mode: 'users', roleId: '', userId: '' });
                      }}
                      className="underline font-semibold cursor-pointer"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Unassign users in Users &amp; Access
                    </button>
                  </span>
                ) : (
                  '0 users are currently assigned to this role.'
                ),
                `${getRolePermissions(deleteTarget.id).length} permission assignment(s) currently linked to this role will be detached.`,
              ]
            : []
        }
        cancelLabel="Keep Role"
        confirmLabel="Delete Role"
        destructive
        confirmDisabled={!!deleteTarget && (roleUsersMap[deleteTarget.id]?.length || 0) > 0}
        typeToConfirm={deleteTarget?.name || ''}
      />
    </div>
  );
};

/* ============================================================================
 * 6. PAGE 2: `/access` — USERS, ROLES & ACCESS
 * ============================================================================ */

const AccessPage = ({
  mode,
  selectedRoleId,
  selectedUserId,
  onChangeMode,
  onSelectRole,
  onSelectUser,
  roles,
  permissions,
  services,
  getRolePermissions,
  userRoles,
  currentUserId,
  currentUserRoleId,
  onSaveRolePermissions,
  onAssignUserRole,
  onRemoveUserRole,
  onCopy,
}) => {
  const activeRoles = useMemo(
    () => roles.filter((r) => r.is_active && r.deleted_at === null),
    [roles]
  );

  const serviceById = useMemo(() => {
    const map = {};
    services.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [services]);

  const roleById = useMemo(() => {
    const map = {};
    roles.forEach((r) => {
      map[r.id] = r;
    });
    return map;
  }, [roles]);

  /* --- Mode A: Manage by Role State --- */
  const effectiveRoleId = useMemo(() => {
    if (selectedRoleId && activeRoles.some((r) => r.id === selectedRoleId)) {
      return selectedRoleId;
    }
    return activeRoles[0]?.id || '';
  }, [selectedRoleId, activeRoles]);

  const targetRole = useMemo(
    () => activeRoles.find((r) => r.id === effectiveRoleId) || null,
    [activeRoles, effectiveRoleId]
  );

  const baselinePerms = useMemo(
    () => (targetRole ? getRolePermissions(targetRole.id) : []),
    [targetRole, getRolePermissions]
  );

  const baselineIds = useMemo(() => baselinePerms.map((p) => p.id), [baselinePerms]);

  const mergedRolePermissions = useMemo(() => {
    const map = new Map();
    permissions.forEach((p) => map.set(p.id, p));
    baselinePerms.forEach((p) => {
      if (!map.has(p.id)) map.set(p.id, p);
    });
    return Array.from(map.values());
  }, [permissions, baselinePerms]);

  const [stagedMap, setStagedMap] = useState({});
  const [roleSearch, setRoleSearch] = useState('');
  const [roleServiceFilter, setRoleServiceFilter] = useState('all');
  const [diffOpen, setDiffOpen] = useState(false);
  const [ackSelfRoleChange, setAckSelfRoleChange] = useState(false);
  const [saveOutcome, setSaveOutcome] = useState(null);

  useEffect(() => {
    setStagedMap({});
    setSaveOutcome(null);
    setAckSelfRoleChange(false);
  }, [effectiveRoleId]);

  useEffect(() => {
    if (!diffOpen) setAckSelfRoleChange(false);
  }, [diffOpen]);

  const isOwnActiveRole = Boolean(targetRole && targetRole.id === currentUserRoleId);

  const getEffectiveGranted = useCallback(
    (permId) => {
      if (Object.prototype.hasOwnProperty.call(stagedMap, permId)) {
        return stagedMap[permId];
      }
      return baselineIds.includes(permId);
    },
    [stagedMap, baselineIds]
  );

  const toggleStagedPerm = (perm) => {
    const current = getEffectiveGranted(perm.id);
    if (!current && !perm.is_active) return;
    const next = !current;
    const base = baselineIds.includes(perm.id);

    setStagedMap((prev) => {
      const updated = { ...prev };
      if (next === base) {
        delete updated[perm.id];
      } else {
        updated[perm.id] = next;
      }
      return updated;
    });
  };

  const pendingChanges = useMemo(() => {
    const grants = [];
    const revokes = [];
    Object.entries(stagedMap).forEach(([permId, val]) => {
      const perm = mergedRolePermissions.find((p) => p.id === permId);
      if (!perm) return;
      if (val) grants.push(perm);
      else revokes.push(perm);
    });
    return { grants, revokes, total: grants.length + revokes.length };
  }, [stagedMap, mergedRolePermissions]);

  const filteredRolePerms = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return mergedRolePermissions.filter((p) => {
      const svc = serviceById[p.service_id];
      const matchesService = roleServiceFilter === 'all' || p.service_id === roleServiceFilter;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (svc?.name || '').toLowerCase().includes(q) ||
        (svc?.identifier || '').toLowerCase().includes(q);
      return matchesService && matchesSearch;
    });
  }, [mergedRolePermissions, serviceById, roleSearch, roleServiceFilter]);

  const groupedRolePerms = useMemo(() => {
    const groups = {};
    filteredRolePerms.forEach((p) => {
      if (!groups[p.service_id]) groups[p.service_id] = [];
      groups[p.service_id].push(p);
    });
    return Object.entries(groups).map(([serviceId, perms]) => ({
      service: serviceById[serviceId] || {
        id: serviceId,
        name: shortUuid(serviceId),
        identifier: shortUuid(serviceId),
        is_active: true,
      },
      perms,
    }));
  }, [filteredRolePerms, serviceById]);

  const handleBulkGroup = (perms, enable) => {
    setStagedMap((prev) => {
      const updated = { ...prev };
      perms.forEach((p) => {
        if (enable && !p.is_active) return;
        const base = baselineIds.includes(p.id);
        if (enable === base) {
          delete updated[p.id];
        } else {
          updated[p.id] = enable;
        }
      });
      return updated;
    });
  };

  const handleCommitRoleChanges = () => {
    if (!targetRole || pendingChanges.total === 0) return;
    const nextIds = mergedRolePermissions
      .filter((p) => getEffectiveGranted(p.id))
      .map((p) => p.id);

    onSaveRolePermissions(targetRole.id, nextIds, {
      added: pendingChanges.grants.map((p) => p.id),
      removed: pendingChanges.revokes.map((p) => p.id),
    });
    setSaveOutcome({ succeeded: pendingChanges.total, failed: 0 });
    setStagedMap({});
    setDiffOpen(false);
  };

  /* --- Mode B: Manage by User State --- */
  const [uuidInput, setUuidInput] = useState(selectedUserId || '');
  const [uuidError, setUuidError] = useState('');
  const [activeUserId, setActiveUserId] = useState(selectedUserId || '');
  const [assignRoleSelect, setAssignRoleSelect] = useState('');
  const [assignSelectError, setAssignSelectError] = useState('');
  const [removeModalOpen, setRemoveModalOpen] = useState(false);
  const [pendingSelfReplaceRoleId, setPendingSelfReplaceRoleId] = useState('');

  useEffect(() => {
    if (selectedUserId && isValidUuid(selectedUserId)) {
      setUuidInput(selectedUserId);
      setActiveUserId(selectedUserId);
      setUuidError('');
    }
  }, [selectedUserId]);

  const currentAssignment = useMemo(
    () => (activeUserId ? userRoles.find((ur) => ur.user_id === activeUserId) || null : null),
    [activeUserId, userRoles]
  );

  const currentAssignedRole = useMemo(
    () => (currentAssignment ? roleById[currentAssignment.role_id] || null : null),
    [currentAssignment, roleById]
  );

  const isSelfTarget = Boolean(activeUserId && activeUserId === currentUserId);
  const slotUsers = useMemo(
    () => (allAuthenticatedUsersSlot.isConfigured ? allAuthenticatedUsersSlot.getUsers() : []),
    []
  );

  const handleLookupUser = (e) => {
    e.preventDefault();
    const trimmed = uuidInput.trim();
    if (!trimmed) {
      setUuidError('User UUID is required');
      return;
    }
    if (!isValidUuid(trimmed)) {
      setUuidError('Enter a valid UUID');
      return;
    }
    setUuidError('');
    setActiveUserId(trimmed);
    setAssignRoleSelect('');
    setAssignSelectError('');
    onSelectUser(trimmed);
  };

  const handleQuickPick = (uid) => {
    setUuidInput(uid);
    setUuidError('');
    setActiveUserId(uid);
    setAssignRoleSelect('');
    setAssignSelectError('');
    onSelectUser(uid);
  };

  const handleAssignSubmit = (e) => {
    e.preventDefault();
    if (!assignRoleSelect) {
      setAssignSelectError('Select a role to assign');
      return;
    }
    if (isSelfTarget && currentAssignment && assignRoleSelect !== currentAssignment.role_id) {
      setPendingSelfReplaceRoleId(assignRoleSelect);
      return;
    }
    onAssignUserRole(activeUserId, assignRoleSelect);
    setAssignRoleSelect('');
    setAssignSelectError('');
  };

  const inheritedGroupedPerms = useMemo(() => {
    if (!currentAssignment) return [];
    const rolePerms = getRolePermissions(currentAssignment.role_id);
    const groups = {};
    rolePerms.forEach((perm) => {
      if (!groups[perm.service_id]) groups[perm.service_id] = [];
      groups[perm.service_id].push(perm);
    });
    return Object.entries(groups).map(([serviceId, perms]) => ({
      service: serviceById[serviceId] || {
        id: serviceId,
        name: shortUuid(serviceId),
        identifier: shortUuid(serviceId),
        is_active: true,
      },
      perms,
    }));
  }, [currentAssignment, getRolePermissions, serviceById]);

  return (
    <div className="space-y-6">
      {/* Standardized Header & Mode Switcher */}
      <PageHeader
        title="Users, Roles & Access"
        description="Stage and review role permission changes or manage single-role user assignments."
        action={
          <SegmentedControl
            ariaLabel="Access management mode"
            value={mode}
            onChange={onChangeMode}
            options={[
              { label: 'Manage by Role', value: 'roles' },
              { label: 'Manage by User', value: 'users' },
            ]}
          />
        }
      />

      {/* Top Summary Metric Cards (4 Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Roles', value: activeRoles.length, desc: 'Available for assignment' },
          { label: 'Permissions', value: permissions.length, desc: 'Synced across services' },
          { label: 'Services', value: services.length, desc: 'Registered services' },
          {
            label: 'Self-Change Warning',
            value: currentUserId ? 'Active' : 'Off',
            desc: currentUserId ? 'Session UUID detected' : 'No user UUID on session',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border p-4 min-w-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <p className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
              {card.label}
            </p>
            <p
              className="tabular-nums text-2xl font-semibold leading-tight mt-2"
              style={{ color: 'var(--text-primary)' }}
            >
              {card.value}
            </p>
            <p className="text-xs mt-1 truncate" title={card.desc} style={{ color: 'var(--text-tertiary)' }}>
              {card.desc}
            </p>
          </div>
        ))}
      </div>

      {/* ==================== MODE A: MANAGE BY ROLE ==================== */}
      {mode === 'roles' && (
        <div className="space-y-6">
          {activeRoles.length === 0 ? (
            <EmptyState
              icon={Shield}
              title="No Active Roles Available"
              description="Create an active role on the Roles & Creation page before managing role permissions."
            />
          ) : (
            <>
              {/* Role Selector & Status Card */}
              <div
                className="rounded-2xl border p-4 sm:p-6 space-y-4"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-separator)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="flex-1 max-w-[420px] min-w-0 space-y-2">
                    <label
                      htmlFor="target-role-select"
                      className="block text-xs font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Target Role
                    </label>
                    <Select
                      id="target-role-select"
                      value={effectiveRoleId}
                      onChange={(e) => onSelectRole(e.target.value)}
                      selectClassName="font-semibold"
                    >
                      {activeRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge variant="neutral">
                      <span className="tabular-nums">{baselineIds.length}</span> Baseline Grants
                    </StatusBadge>
                    {isOwnActiveRole && (
                      <StatusBadge variant="warning" icon={AlertTriangle}>
                        Your Active Role
                      </StatusBadge>
                    )}
                    {pendingChanges.total > 0 && (
                      <StatusBadge variant="accent">
                        <span className="tabular-nums">{pendingChanges.total}</span> Staged
                      </StatusBadge>
                    )}
                  </div>
                </div>

                {targetRole?.description && (
                  <p className="text-sm leading-normal max-w-[65ch]" style={{ color: 'var(--text-secondary)' }}>
                    {targetRole.description}
                  </p>
                )}

                {isOwnActiveRole && (
                  <div
                    className="flex items-start gap-3 p-4 rounded-xl border text-sm leading-normal"
                    style={{
                      backgroundColor: 'var(--status-warning-bg)',
                      borderColor: 'var(--status-warning-border)',
                      color: 'var(--status-warning)',
                    }}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Editing Your Active Role
                      </p>
                      <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Permission updates to this role apply to your signed-in session immediately.
                        You will be asked to review and confirm before saving.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Save Outcome Banner */}
              {saveOutcome && (
                <div
                  className="flex items-center justify-between gap-3 p-4 rounded-xl border text-sm font-medium"
                  style={{
                    backgroundColor: 'var(--status-success-bg)',
                    borderColor: 'var(--status-success-border)',
                    color: 'var(--status-success)',
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    <span className="truncate">
                      {saveOutcome.failed === 0
                        ? `All ${saveOutcome.succeeded} permission changes saved.`
                        : `${saveOutcome.succeeded} succeeded, ${saveOutcome.failed} failed (failed changes remain staged below).`}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss save status"
                    onClick={() => setSaveOutcome(null)}
                    className="btn-ghost w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Search & Service Filter Bar */}
              <div
                className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-end gap-4"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-separator)',
                }}
              >
                <div className="flex-1 min-w-0 space-y-2">
                  <label
                    htmlFor="role-perm-search"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Search Permissions
                  </label>
                  <div className="relative">
                    <Search
                      className="w-4 h-4 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={ICON_STROKE}
                      style={{ color: 'var(--text-tertiary)' }}
                      aria-hidden="true"
                    />
                    <input
                      id="role-perm-search"
                      type="search"
                      value={roleSearch}
                      onChange={(e) => setRoleSearch(e.target.value)}
                      placeholder="Search key, service, or description..."
                      className="input-control w-full min-h-[44px] sm:h-10 pl-9 pr-3 rounded-xl text-[16px] sm:text-sm"
                    />
                  </div>
                </div>

                <div className="sm:w-[240px] space-y-2">
                  <label
                    htmlFor="role-perm-service"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Service
                  </label>
                  <Select
                    id="role-perm-service"
                    value={roleServiceFilter}
                    onChange={(e) => setRoleServiceFilter(e.target.value)}
                  >
                    <option value="all">All Services</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </Select>
                </div>

                {(roleSearch || roleServiceFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setRoleSearch('');
                      setRoleServiceFilter('all');
                    }}
                    className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Service-Grouped Permission Cards */}
              {groupedRolePerms.length === 0 ? (
                <EmptyState
                  icon={KeyRound}
                  title="No permissions match your current filters."
                  description="Clear or adjust the search and service filters to view permissions."
                  actionLabel="Reset Filters"
                  onAction={() => {
                    setRoleSearch('');
                    setRoleServiceFilter('all');
                  }}
                />
              ) : (
                <div className="space-y-4">
                  {groupedRolePerms.map(({ service, perms }) => {
                    const enabledCount = perms.filter((p) => getEffectiveGranted(p.id)).length;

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
                        <div
                          className="px-4 sm:px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-separator)',
                          }}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base font-semibold leading-[1.4] truncate" title={service.name} style={{ color: 'var(--text-primary)' }}>
                                {service.name}
                              </h3>
                              <span
                                className="text-xs font-mono-code px-2 py-0.5 rounded-md border"
                                style={{
                                  backgroundColor: 'var(--bg-surface)',
                                  borderColor: 'var(--border-separator)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                {service.identifier}
                              </span>
                              {!service.is_active && (
                                <StatusBadge variant="warning" dot>
                                  Inactive Service
                                </StatusBadge>
                              )}
                            </div>
                            <p className="text-xs tabular-nums mt-1" style={{ color: 'var(--text-secondary)' }}>
                              {enabledCount} of {perms.length} permissions enabled
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleBulkGroup(perms, true)}
                              className="pressable btn-secondary h-8 px-3 rounded-lg text-xs font-medium cursor-pointer"
                            >
                              Enable All
                            </button>
                            <button
                              type="button"
                              onClick={() => handleBulkGroup(perms, false)}
                              className="pressable btn-ghost h-8 px-3 rounded-lg text-xs font-medium cursor-pointer"
                            >
                              Clear All
                            </button>
                          </div>
                        </div>

                        <div className="divide-y" style={{ borderColor: 'var(--border-separator)' }}>
                          {perms.map((perm) => {
                            const isGranted = getEffectiveGranted(perm.id);
                            const isStaged = Object.prototype.hasOwnProperty.call(stagedMap, perm.id);
                            const desc = formatOptionalText(perm.description);

                            let stateLabel = isGranted ? 'Allowed' : 'Not granted';
                            let stateVariant = isGranted ? 'success' : 'neutral';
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
                                className="table-row-hover px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span
                                      className="text-sm font-semibold font-mono-code wrap-anywhere"
                                      style={{ color: 'var(--text-primary)' }}
                                    >
                                      {perm.name}
                                    </span>
                                    {!perm.is_active && (
                                      <StatusBadge variant="danger" dot>
                                        Inactive
                                      </StatusBadge>
                                    )}
                                  </div>
                                  <p className="text-sm leading-normal max-w-[65ch]" style={{ color: 'var(--text-secondary)' }}>
                                    {desc}
                                  </p>
                                  {!perm.is_active && !isGranted && (
                                    <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                                      Inactive permissions cannot be assigned
                                    </p>
                                  )}
                                  {!perm.is_active && isGranted && (
                                    <p className="text-xs" style={{ color: 'var(--status-warning)' }}>
                                      Inactive permission currently assigned — toggle off to remove
                                    </p>
                                  )}
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                  <StatusBadge variant={stateVariant}>{stateLabel}</StatusBadge>
                                  <ToggleSwitch
                                    checked={isGranted}
                                    disabled={!isGranted && !perm.is_active}
                                    onChange={() => toggleStagedPerm(perm)}
                                    ariaLabel={`Toggle ${perm.name}`}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Sticky Bottom Pending Action Bar */}
              {pendingChanges.total > 0 && (
                <div className="sticky bottom-4 z-20 animate-sheet">
                  <div
                    className="rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      boxShadow: 'var(--shadow-float)',
                    }}
                  >
                    <div className="flex items-center gap-2 flex-wrap text-sm">
                      <span className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                        {pendingChanges.total} pending change(s)
                      </span>
                      {pendingChanges.grants.length > 0 && (
                        <StatusBadge variant="success">
                          +{pendingChanges.grants.length} Grant
                        </StatusBadge>
                      )}
                      {pendingChanges.revokes.length > 0 && (
                        <StatusBadge variant="danger">
                          -{pendingChanges.revokes.length} Revoke
                        </StatusBadge>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDiffOpen(true)}
                        className="pressable btn-secondary min-h-[40px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer"
                      >
                        Review Diff
                      </button>
                      <button
                        type="button"
                        onClick={() => setStagedMap({})}
                        className="pressable btn-ghost min-h-[40px] sm:h-10 px-3 rounded-xl text-sm font-medium cursor-pointer"
                      >
                        Discard
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          isOwnActiveRole ? setDiffOpen(true) : handleCommitRoleChanges()
                        }
                        className="pressable btn-primary min-h-[40px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* DiffReviewSheet */}
              <ResponsiveModal
                open={diffOpen}
                onClose={() => setDiffOpen(false)}
                title="Review Permission Changes"
                subtitle={`Staged changes for role "${targetRole?.name || ''}" (${pendingChanges.total} pending)`}
                maxWidth="600px"
                footer={
                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setStagedMap({});
                        setDiffOpen(false);
                      }}
                      className="pressable btn-danger min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer"
                    >
                      Discard All
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDiffOpen(false)}
                        className="pressable btn-secondary flex-1 sm:flex-initial min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer"
                      >
                        Keep Editing
                      </button>
                      <button
                        type="button"
                        disabled={isOwnActiveRole && !ackSelfRoleChange}
                        onClick={handleCommitRoleChanges}
                        className="pressable btn-primary flex-1 sm:flex-initial min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Confirm &amp; Save ({pendingChanges.total})
                      </button>
                    </div>
                  </div>
                }
              >
                <div className="space-y-4">
                  <p className="text-sm leading-normal" style={{ color: 'var(--text-secondary)' }}>
                    Each permission change is submitted individually. If any request fails, only
                    failed changes remain staged so you can retry them.
                  </p>

                  {isOwnActiveRole && (
                    <div
                      className="p-4 rounded-xl border space-y-3 text-sm leading-normal"
                      style={{
                        backgroundColor: 'var(--status-warning-bg)',
                        borderColor: 'var(--status-warning-border)',
                        color: 'var(--status-warning)',
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={ICON_STROKE} aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            You are modifying your own active role
                          </p>
                          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                            Removing access control permissions from your assigned role may
                            immediately restrict your access to this console.
                          </p>
                        </div>
                      </div>
                      <label className="flex items-center gap-3 cursor-pointer pt-1" style={{ color: 'var(--text-primary)' }}>
                        <input
                          type="checkbox"
                          checked={ackSelfRoleChange}
                          onChange={(e) => setAckSelfRoleChange(e.target.checked)}
                          className="w-4 h-4 accent-current shrink-0"
                        />
                        <span className="text-xs font-medium">
                          I understand these changes apply to my current active role
                        </span>
                      </label>
                    </div>
                  )}

                  {pendingChanges.grants.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                        Permissions to Grant ({pendingChanges.grants.length})
                      </h4>
                      <div
                        className="rounded-xl border divide-y overflow-hidden"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-separator)',
                        }}
                      >
                        {pendingChanges.grants.map((p) => {
                          const svc = serviceById[p.service_id];
                          return (
                            <div key={p.id} className="p-4 flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <span className="text-sm font-semibold font-mono-code wrap-anywhere">
                                  {p.name}
                                </span>
                                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                                  {formatOptionalText(p.description)}
                                </p>
                                <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                                  {svc?.name || shortUuid(p.service_id)}
                                </p>
                              </div>
                              <StatusBadge variant="success">+ Grant</StatusBadge>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {pendingChanges.revokes.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                        Permissions to Revoke ({pendingChanges.revokes.length})
                      </h4>
                      <div
                        className="rounded-xl border divide-y overflow-hidden"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--border-separator)',
                        }}
                      >
                        {pendingChanges.revokes.map((p) => {
                          const svc = serviceById[p.service_id];
                          return (
                            <div key={p.id} className="p-4 flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <span className="text-sm font-semibold font-mono-code wrap-anywhere">
                                  {p.name}
                                </span>
                                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                                  {formatOptionalText(p.description)}
                                </p>
                                <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                                  {svc?.name || shortUuid(p.service_id)}
                                </p>
                              </div>
                              <StatusBadge variant="danger">- Revoke</StatusBadge>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </ResponsiveModal>
            </>
          )}
        </div>
      )}

      {/* ==================== MODE B: MANAGE BY USER ==================== */}
      {mode === 'users' && (
        <div className="space-y-6">
          {/* Card 1: Lookup User by UUID */}
          <div
            className="rounded-2xl border p-4 sm:p-6 space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div>
              <h2 className="text-lg font-semibold leading-[1.3]" style={{ color: 'var(--text-primary)' }}>
                Lookup User by UUID
              </h2>
              <p className="text-sm leading-normal mt-1 max-w-[65ch]" style={{ color: 'var(--text-secondary)' }}>
                Enter an active Auth user UUID or pick a discovered user below. Queries run only
                when you submit a valid UUID or select a chip.
              </p>
            </div>

            <form onSubmit={handleLookupUser} noValidate className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-3">
                <label htmlFor="user-lookup-uuid" className="sr-only">
                  User UUID
                </label>
                <input
                  id="user-lookup-uuid"
                  type="text"
                  value={uuidInput}
                  onChange={(e) => {
                    setUuidInput(e.target.value);
                    setUuidError('');
                  }}
                  placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                  className="input-control flex-1 min-h-[44px] sm:h-10 px-3 rounded-xl text-[16px] sm:text-sm font-mono-code"
                  style={{
                    borderColor: uuidError ? 'var(--status-danger-border)' : undefined,
                  }}
                />
                {/* Primary when no user is selected; secondary once a user card has the primary Assign/Replace CTA */}
                <button
                  type="submit"
                  className={`pressable min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer shrink-0 ${
                    activeUserId ? 'btn-secondary' : 'btn-primary'
                  }`}
                >
                  Lookup User
                </button>
              </div>
              {uuidError && (
                <p className="text-xs font-medium" style={{ color: 'var(--status-danger)' }}>
                  {uuidError}
                </p>
              )}
            </form>

            {/* Quick-Pick Active Identities */}
            <div className="pt-3 border-t space-y-2" style={{ borderColor: 'var(--border-separator)' }}>
              <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                Quick-Pick Active Identities
              </p>
              <div className="flex flex-wrap gap-2">
                {currentUserId && (
                  <button
                    type="button"
                    onClick={() => handleQuickPick(currentUserId)}
                    title={currentUserId}
                    className={`pressable inline-flex items-center gap-2 min-h-[36px] sm:h-8 px-3 rounded-full text-xs font-medium cursor-pointer max-w-full ${
                      activeUserId === currentUserId ? 'btn-primary' : 'btn-subtle'
                    }`}
                  >
                    <User className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    <span className="truncate">My Account ({shortUuid(currentUserId)})</span>
                  </button>
                )}
                {userRoles
                  .filter((ur) => ur.user_id !== currentUserId)
                  .map((ur) => {
                    const roleName = roleById[ur.role_id]?.name || 'Active Role';
                    const isSelected = activeUserId === ur.user_id;
                    return (
                      <button
                        key={ur.user_id}
                        type="button"
                        onClick={() => handleQuickPick(ur.user_id)}
                        title={`${ur.user_id} · ${roleName}`}
                        className={`pressable inline-flex items-center gap-1.5 min-h-[36px] sm:h-8 px-3 rounded-full text-xs font-medium cursor-pointer max-w-full ${
                          isSelected ? 'btn-primary' : 'btn-subtle'
                        }`}
                      >
                        <span className="font-mono-code shrink-0">{shortUuid(ur.user_id)}</span>
                        <span className="truncate">· {roleName}</span>
                      </button>
                    );
                  })}
                {slotUsers.map((entry) => (
                  <button
                    key={entry.user_id}
                    type="button"
                    onClick={() => handleQuickPick(entry.user_id)}
                    className="pressable btn-subtle inline-flex items-center gap-1.5 min-h-[36px] sm:h-8 px-3 rounded-full text-xs font-mono-code cursor-pointer max-w-full"
                  >
                    <span className="truncate">{entry.label || shortUuid(entry.user_id)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Empty State before lookup */}
          {!activeUserId ? (
            <EmptyState
              icon={UserCheck}
              title="No User Selected"
              description="Submit a valid user UUID or pick a quick-pick chip above to view and manage that user's role assignment."
            />
          ) : (
            <>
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
                      <h2 className="text-lg font-semibold leading-[1.3]" style={{ color: 'var(--text-primary)' }}>
                        User Role Assignment
                      </h2>
                      {isSelfTarget && (
                        <StatusBadge variant="accent">Your Account</StatusBadge>
                      )}
                    </div>
                    <CopyChip
                      value={activeUserId}
                      displayValue={activeUserId}
                      onCopy={onCopy}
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
                      <p className="text-base font-semibold leading-[1.4] truncate" title={currentAssignedRole?.name || 'Active Role'} style={{ color: 'var(--text-primary)' }}>
                        {currentAssignedRole?.name || 'Active Role'}
                      </p>
                      <div className="flex items-center gap-3 flex-wrap text-xs" style={{ color: 'var(--text-secondary)' }}>
                        <span className="font-mono-code" title={currentAssignment.role_id}>{shortUuid(currentAssignment.role_id)}</span>
                        <span className="tabular-nums" title={currentAssignment.assigned_at}>
                          Assigned {formatIsoTimestamp(currentAssignment.assigned_at)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setRemoveModalOpen(true)}
                      className="pressable btn-danger inline-flex items-center justify-center gap-2 min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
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
                    This user currently has no active role assigned. Select a role below to grant
                    access.
                  </div>
                )}

                {isSelfTarget && currentAssignment && (
                  <div
                    className="flex items-start gap-3 p-4 rounded-xl border text-xs leading-normal"
                    style={{
                      backgroundColor: 'var(--status-warning-bg)',
                      borderColor: 'var(--status-warning-border)',
                      color: 'var(--status-warning)',
                    }}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    <span>
                      Changing or removing your own role takes effect immediately and may limit your
                      access to this console. You will be asked to confirm before applying.
                    </span>
                  </div>
                )}

                {/* Assign / Replace Form — Primary Filled CTA */}
                <form onSubmit={handleAssignSubmit} noValidate className="space-y-2 pt-4 border-t" style={{ borderColor: 'var(--border-separator)' }}>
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
                    <Select
                      id="user-assign-role-select"
                      value={assignRoleSelect}
                      onChange={(e) => {
                        setAssignRoleSelect(e.target.value);
                        setAssignSelectError('');
                      }}
                      className="flex-1"
                      style={{
                        borderColor: assignSelectError ? 'var(--status-danger-border)' : undefined,
                      }}
                    >
                      <option value="">Select an active role...</option>
                      {activeRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </Select>
                    <button
                      type="submit"
                      className="pressable btn-primary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer shrink-0"
                    >
                      {currentAssignment ? 'Replace Role' : 'Assign Role'}
                    </button>
                  </div>
                  {assignSelectError && (
                    <p className="text-xs font-medium" style={{ color: 'var(--status-danger)' }}>
                      {assignSelectError}
                    </p>
                  )}
                </form>
              </div>

              {/* Card 3: Inherited Effective Permissions */}
              {currentAssignment && (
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
                        <h3 className="text-lg font-semibold leading-[1.3]" style={{ color: 'var(--text-primary)' }}>
                          Inherited Effective Permissions
                        </h3>
                        <StatusBadge variant="neutral">Read-Only · Role Inheritance</StatusBadge>
                      </div>
                      <p className="text-sm leading-normal mt-1 max-w-[65ch]" style={{ color: 'var(--text-secondary)' }}>
                        Users inherit permissions directly from their single active role (
                        {currentAssignedRole?.name || 'Active Role'}).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectRole(currentAssignment.role_id);
                        onChangeMode('roles');
                      }}
                      className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
                    >
                      Edit Role Permissions
                    </button>
                  </div>

                  {inheritedGroupedPerms.length === 0 ? (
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
                      {inheritedGroupedPerms.map(({ service, perms }) => (
                        <div
                          key={service.id}
                          className="rounded-xl border overflow-hidden"
                          style={{ borderColor: 'var(--border-separator)' }}
                        >
                          <div
                            className="px-4 py-3 border-b text-xs font-semibold uppercase tracking-wider"
                            style={{
                              backgroundColor: 'var(--bg-elevated)',
                              borderColor: 'var(--border-separator)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {service.name} ({service.identifier})
                          </div>
                          <div className="divide-y" style={{ borderColor: 'var(--border-separator)' }}>
                            {perms.map((perm) => (
                              <div
                                key={perm.id}
                                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <span className="text-sm font-semibold font-mono-code wrap-anywhere">
                                    {perm.name}
                                  </span>
                                  <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                                    {formatOptionalText(perm.description)}
                                  </p>
                                </div>
                                <StatusBadge variant={perm.is_active ? 'success' : 'danger'} dot>
                                  {perm.is_active ? 'Inherited' : 'Inactive'}
                                </StatusBadge>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ConfirmActionModal — Remove User Role */}
              <ConfirmActionModal
                open={removeModalOpen}
                onClose={() => setRemoveModalOpen(false)}
                onConfirm={() => {
                  onRemoveUserRole(activeUserId);
                }}
                title="Remove User Role?"
                description={`Remove the active role "${currentAssignedRole?.name || 'Active Role'}" from user ${activeUserId}?`}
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

              {/* ConfirmActionModal — Replace Own Active Role Warning */}
              <ConfirmActionModal
                open={Boolean(pendingSelfReplaceRoleId)}
                onClose={() => setPendingSelfReplaceRoleId('')}
                onConfirm={() => {
                  onAssignUserRole(activeUserId, pendingSelfReplaceRoleId);
                  setAssignRoleSelect('');
                  setAssignSelectError('');
                  setPendingSelfReplaceRoleId('');
                }}
                title="Replace Your Own Active Role?"
                description={`Replace your current role with "${
                  roleById[pendingSelfReplaceRoleId]?.name || 'selected role'
                }"?`}
                consequences={[
                  'Your active session permissions will change immediately.',
                  'If the new role does not grant access control permissions, you may lose access to this console.',
                ]}
                cancelLabel="Keep Current Role"
                confirmLabel="Replace Role"
                destructive
              />
            </>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 7. PAGE 3: `/permissions` — AVAILABLE PERMISSIONS CATALOG (Read-Only)
 * ============================================================================ */

const PermissionsPage = ({
  roles,
  services,
  permissions,
  getRolePermissions,
  getPermissionRoles,
  userRoles,
  onNavigateAccess,
  onCopy,
  onRefresh,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [assignmentFilter, setAssignmentFilter] = useState('all');
  const [inspectedPermId, setInspectedPermId] = useState(null);
  const [copiedKeyId, setCopiedKeyId] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const serviceById = useMemo(() => {
    const map = {};
    services.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [services]);

  const roleUsersMap = useMemo(() => {
    const map = {};
    userRoles.forEach((ur) => {
      if (!map[ur.role_id]) map[ur.role_id] = [];
      map[ur.role_id].push(ur);
    });
    return map;
  }, [userRoles]);

  const activeRoleCoverageMap = useMemo(() => {
    const counts = {};
    roles
      .filter((r) => r.is_active && r.deleted_at === null)
      .forEach((role) => {
        getRolePermissions(role.id).forEach((p) => {
          counts[p.id] = (counts[p.id] || 0) + 1;
        });
      });
    return counts;
  }, [roles, getRolePermissions]);

  const serverFilteredPermissions = useMemo(() => {
    return permissions.filter((p) => {
      const matchesService = serviceFilter === 'all' || p.service_id === serviceFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && p.is_active) ||
        (statusFilter === 'inactive' && !p.is_active);
      return matchesService && matchesStatus;
    });
  }, [permissions, serviceFilter, statusFilter]);

  const activeCount = useMemo(
    () => serverFilteredPermissions.filter((p) => p.is_active).length,
    [serverFilteredPermissions]
  );
  const grantedCount = useMemo(
    () =>
      serverFilteredPermissions.filter((p) => (activeRoleCoverageMap[p.id] || 0) > 0).length,
    [serverFilteredPermissions, activeRoleCoverageMap]
  );
  const unassignedCount = serverFilteredPermissions.length - grantedCount;

  const filteredPermissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return serverFilteredPermissions.filter((p) => {
      const svc = serviceById[p.service_id];
      const roleCount = activeRoleCoverageMap[p.id] || 0;

      const matchesCoverage =
        assignmentFilter === 'all' ||
        (assignmentFilter === 'granted' && roleCount > 0) ||
        (assignmentFilter === 'unassigned' && roleCount === 0);
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (svc?.name || '').toLowerCase().includes(q) ||
        (svc?.identifier || '').toLowerCase().includes(q);

      return matchesCoverage && matchesSearch;
    });
  }, [
    serverFilteredPermissions,
    serviceById,
    activeRoleCoverageMap,
    searchQuery,
    assignmentFilter,
  ]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    serviceFilter !== 'all' ||
    statusFilter !== 'all' ||
    assignmentFilter !== 'all';

  const clearAllFilters = () => {
    setSearchQuery('');
    setServiceFilter('all');
    setStatusFilter('all');
    setAssignmentFilter('all');
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      if (onRefresh) onRefresh();
    }, 320);
  };

  const mobileGrouped = useMemo(() => {
    const groups = {};
    filteredPermissions.forEach((p) => {
      if (!groups[p.service_id]) groups[p.service_id] = [];
      groups[p.service_id].push(p);
    });
    return Object.entries(groups).map(([serviceId, perms]) => ({
      service: serviceById[serviceId] || {
        id: serviceId,
        name: shortUuid(serviceId),
        identifier: shortUuid(serviceId),
      },
      perms,
    }));
  }, [filteredPermissions, serviceById]);

  const inspectedPerm = useMemo(
    () => permissions.find((p) => p.id === inspectedPermId) || null,
    [permissions, inspectedPermId]
  );

  const handleCopyKey = (perm, e) => {
    if (e) e.stopPropagation();
    copyToClipboard(perm.name);
    setCopiedKeyId(perm.id);
    if (onCopy) onCopy(perm.name);
    setTimeout(() => setCopiedKeyId((prev) => (prev === perm.id ? null : prev)), 1600);
  };

  const effectiveUsersForPermission = useCallback(
    (permId) => {
      const activeGrantingRoles = getPermissionRoles(permId).filter(
        (r) => r.is_active && r.deleted_at === null
      );
      const userMap = new Map();
      activeGrantingRoles.forEach((role) => {
        (roleUsersMap[role.id] || []).forEach((assignment) => {
          if (!userMap.has(assignment.user_id)) {
            userMap.set(assignment.user_id, {
              user_id: assignment.user_id,
              assigned_at: assignment.assigned_at,
              roles: [role],
            });
          } else {
            userMap.get(assignment.user_id).roles.push(role);
          }
        });
      });
      return Array.from(userMap.values());
    },
    [getPermissionRoles, roleUsersMap]
  );

  return (
    <div className="space-y-6">
      {/* Standardized Header */}
      <PageHeader
        title="Available Permissions Catalog"
        badge={
          <StatusBadge variant="neutral" icon={Lock}>
            Read-Only
          </StatusBadge>
        }
        description="Audit canonical permission keys, lifecycle status, and live role coverage across registered services."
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

      {/* Read-Only Governance Notice */}
      <div
        className="flex items-start gap-3 p-4 rounded-xl border text-sm leading-normal"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
          color: 'var(--text-secondary)',
        }}
      >
        <Info className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={ICON_STROKE} style={{ color: 'var(--text-primary)' }} aria-hidden="true" />
        <span>
          Read-only catalog synced from service permission definitions. Permissions cannot be
          created manually.
        </span>
      </div>

      {/* Clickable Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Permissions',
            value: serverFilteredPermissions.length,
            desc: 'Show all synced permissions',
            active: statusFilter === 'all' && assignmentFilter === 'all',
            onClick: () => {
              setStatusFilter('all');
              setAssignmentFilter('all');
            },
          },
          {
            label: 'Active Permissions',
            value: activeCount,
            desc: 'Enabled in service definitions',
            active: statusFilter === 'active',
            onClick: () => setStatusFilter('active'),
          },
          {
            label: 'Granted to Roles',
            value: grantedCount,
            desc: 'Assigned to at least one active role',
            active: assignmentFilter === 'granted',
            onClick: () => setAssignmentFilter('granted'),
          },
          {
            label: 'Unassigned Permissions',
            value: unassignedCount,
            desc: 'Zero active roles currently linked',
            active: assignmentFilter === 'unassigned',
            onClick: () => setAssignmentFilter('unassigned'),
          },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={card.onClick}
            className="pressable card-clickable rounded-2xl border p-4 text-left cursor-pointer min-w-0"
            style={{
              backgroundColor: card.active ? 'var(--bg-elevated)' : 'var(--bg-surface)',
              borderColor: card.active ? 'var(--border-strong)' : 'var(--border-separator)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <p className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
              {card.label}
            </p>
            <p className="tabular-nums text-2xl font-semibold leading-tight mt-2" style={{ color: 'var(--text-primary)' }}>
              {card.value}
            </p>
            <p className="text-xs mt-1 truncate" title={card.desc} style={{ color: 'var(--text-tertiary)' }}>
              {card.desc}
            </p>
          </button>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <div
        className="rounded-2xl border p-4 space-y-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
          <div className="sm:col-span-2 lg:col-span-5 min-w-0 space-y-2">
            <label htmlFor="cat-search" className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Search Permissions
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={ICON_STROKE}
                style={{ color: 'var(--text-tertiary)' }}
                aria-hidden="true"
              />
              <input
                id="cat-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Canonical key, description, or service…"
                className="input-control w-full min-h-[44px] sm:h-10 pl-9 pr-3 rounded-xl text-[16px] sm:text-sm"
              />
            </div>
          </div>

          <div className="lg:col-span-3 space-y-2">
            <label htmlFor="cat-service" className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Service
            </label>
            <Select
              id="cat-service"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
            >
              <option value="all">All Services</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="lg:col-span-2 space-y-2">
            <label htmlFor="cat-status" className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Status
            </label>
            <Select
              id="cat-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>

          <div className="lg:col-span-2 space-y-2">
            <label htmlFor="cat-coverage" className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Coverage
            </label>
            <Select
              id="cat-coverage"
              value={assignmentFilter}
              onChange={(e) => setAssignmentFilter(e.target.value)}
            >
              <option value="all">All Coverage</option>
              <option value="granted">Granted to Roles</option>
              <option value="unassigned">Unassigned</option>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t text-xs" style={{ borderColor: 'var(--border-separator)' }}>
          <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            Showing <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>{filteredPermissions.length}</strong> of{' '}
            <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>{serverFilteredPermissions.length}</strong> permissions
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold underline cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Loading Skeleton / Empty States / Directory */}
      {isRefreshing ? (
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
          onAction={clearAllFilters}
        />
      ) : (
        <>
          {/* DESKTOP TABLE */}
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
                    className="border-b"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-separator)',
                    }}
                  >
                    <th className="py-3 px-4 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Service
                    </th>
                    <th className="py-3 px-4 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Canonical Key &amp; Description
                    </th>
                    <th className="py-3 px-4 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Status
                    </th>
                    <th className="py-3 px-4 text-xs font-medium text-right" style={{ color: 'var(--text-secondary)' }}>
                      Granting Roles
                    </th>
                    <th className="py-3 px-4 text-xs font-medium text-right" style={{ color: 'var(--text-secondary)' }}>
                      Inspect
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-separator)' }}>
                  {filteredPermissions.map((perm) => {
                    const svc = serviceById[perm.service_id];
                    const roleCount = activeRoleCoverageMap[perm.id] || 0;
                    const desc = formatOptionalText(perm.description);

                    return (
                      <tr key={perm.id} className="table-row-hover">
                        <td className="py-4 px-4 align-top max-w-[200px]">
                          <p className="text-sm font-medium truncate" title={svc?.name || perm.service_id} style={{ color: 'var(--text-primary)' }}>
                            {svc?.name || shortUuid(perm.service_id)}
                          </p>
                          <p className="text-xs font-mono-code truncate mt-0.5" title={svc?.identifier || perm.service_id} style={{ color: 'var(--text-tertiary)' }}>
                            {svc?.identifier || shortUuid(perm.service_id)}
                          </p>
                        </td>
                        <td className="py-4 px-4 align-top max-w-[440px]">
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
                                {copiedKeyId === perm.id ? 'Copied' : 'Copy'}
                              </button>
                            </div>
                            <p
                              className="text-sm leading-normal mt-1 line-clamp-2"
                              title={desc}
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {desc}
                            </p>
                          </div>
                        </td>
                        <td className="py-4 px-4 align-top">
                          <StatusBadge variant={perm.is_active ? 'success' : 'danger'} dot>
                            {perm.is_active ? 'Active' : 'Inactive'}
                          </StatusBadge>
                        </td>
                        <td className="py-4 px-4 text-right align-top">
                          <span className="tabular-nums text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {roleCount}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right align-top">
                          <button
                            type="button"
                            onClick={() => setInspectedPermId(perm.id)}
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

          {/* MOBILE INSET-GROUPED LISTS — Secondary Card Actions (No Competing Filled Buttons) */}
          <div className="md:hidden space-y-4">
            {mobileGrouped.map(({ service, perms }) => (
              <div
                key={service.id}
                className="rounded-2xl border overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-separator)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div
                  className="px-4 py-3 border-b flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-separator)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" title={service.name} style={{ color: 'var(--text-primary)' }}>
                      {service.name}
                    </p>
                    <p className="text-xs font-mono-code truncate" style={{ color: 'var(--text-tertiary)' }}>
                      {service.identifier}
                    </p>
                  </div>
                  <StatusBadge variant="neutral">
                    <span className="tabular-nums">{perms.length}</span>
                  </StatusBadge>
                </div>

                <div className="divide-y" style={{ borderColor: 'var(--border-separator)' }}>
                  {perms.map((perm) => {
                    const roleCount = activeRoleCoverageMap[perm.id] || 0;
                    const desc = formatOptionalText(perm.description);

                    return (
                      <div key={perm.id} className="p-4 space-y-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold font-mono-code wrap-anywhere" style={{ color: 'var(--text-primary)' }}>
                            {perm.name}
                          </p>
                          <p className="text-sm leading-normal mt-1 line-clamp-2" title={desc} style={{ color: 'var(--text-secondary)' }}>
                            {desc}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <StatusBadge variant={perm.is_active ? 'success' : 'danger'} dot>
                            {perm.is_active ? 'Active' : 'Inactive'}
                          </StatusBadge>
                          <StatusBadge variant="neutral">
                            <span className="tabular-nums">{roleCount}</span> {roleCount === 1 ? 'role' : 'roles'}
                          </StatusBadge>
                        </div>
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
                            onClick={() => setInspectedPermId(perm.id)}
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
            ))}
          </div>
        </>
      )}

      {/* PermissionInspectorSheet */}
      <ResponsiveModal
        open={!!inspectedPerm}
        onClose={() => setInspectedPermId(null)}
        title="Permission Coverage & Metadata"
        subtitle="Read-only definition synchronized from trusted service permission declarations."
        maxWidth="620px"
        footer={
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              Changes to permissions are managed exclusively via service config sync.
            </p>
            <button
              type="button"
              onClick={() => setInspectedPermId(null)}
              className="pressable btn-primary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer shrink-0"
            >
              Close
            </button>
          </div>
        }
      >
        {inspectedPerm && (() => {
          const svc = serviceById[inspectedPerm.service_id];
          const grantingRoles = getPermissionRoles(inspectedPerm.id);
          const effectiveUsers = effectiveUsersForPermission(inspectedPerm.id);

          return (
            <div className="space-y-6">
              {/* Identity Card */}
              <div
                className="rounded-xl p-4 space-y-3"
                style={{ backgroundColor: 'var(--bg-elevated)' }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                      Canonical Permission Key
                    </p>
                    <p className="text-base font-semibold font-mono-code wrap-anywhere mt-1" style={{ color: 'var(--text-primary)' }}>
                      {inspectedPerm.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleCopyKey(inspectedPerm, e)}
                    className="pressable btn-secondary inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                  >
                    {copiedKeyId === inspectedPerm.id ? (
                      <Check className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    ) : (
                      <Copy className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                    )}
                    <span>{copiedKeyId === inspectedPerm.id ? 'Copied' : 'Copy Key'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <StatusBadge variant={inspectedPerm.is_active ? 'success' : 'danger'} dot>
                    {inspectedPerm.is_active ? 'Active' : 'Inactive'}
                  </StatusBadge>
                  {svc && !svc.is_active && (
                    <StatusBadge variant="warning" dot>Service Inactive</StatusBadge>
                  )}
                </div>

                <div className="pt-3 border-t space-y-3 text-sm" style={{ borderColor: 'var(--border-separator)' }}>
                  <div>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                      Description
                    </p>
                    <p className="mt-1 leading-normal" style={{ color: 'var(--text-primary)' }}>
                      {formatOptionalText(inspectedPerm.description)}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                        Permission UUID
                      </p>
                      <div className="mt-1">
                        <CopyChip
                          value={inspectedPerm.id}
                          displayValue={shortUuid(inspectedPerm.id)}
                          onCopy={onCopy}
                          label="Copy permission UUID"
                        />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                        Owning Service
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                          {svc?.name || shortUuid(inspectedPerm.service_id)}
                        </span>
                        {svc?.identifier && (
                          <span className="text-xs font-mono-code" style={{ color: 'var(--text-tertiary)' }}>
                            ({svc.identifier})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Optional Metadata JSON */}
              {inspectedPerm.metadata_json !== null && inspectedPerm.metadata_json !== undefined && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Metadata JSON
                  </h4>
                  <pre
                    className="rounded-xl border p-4 text-xs font-mono-code overflow-x-auto"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-separator)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {JSON.stringify(inspectedPerm.metadata_json, null, 2)}
                  </pre>
                </div>
              )}

              {/* Granting Roles */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Granting Roles ({grantingRoles.length})
                </h4>
                {grantingRoles.length === 0 ? (
                  <p
                    className="text-sm p-4 rounded-xl"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    No roles currently grant this permission.
                  </p>
                ) : (
                  <div
                    className="rounded-xl border divide-y overflow-hidden"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-separator)',
                    }}
                  >
                    {grantingRoles.map((role) => {
                      const isActiveRole = role.is_active && role.deleted_at === null;
                      const uCount = roleUsersMap[role.id]?.length || 0;
                      return (
                        <div
                          key={role.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                                {role.name}
                              </span>
                              <StatusBadge variant={isActiveRole ? 'success' : 'danger'} dot>
                                {isActiveRole ? 'Active' : 'Inactive'}
                              </StatusBadge>
                              <span className="text-xs tabular-nums" style={{ color: 'var(--text-tertiary)' }}>
                                {uCount} user(s)
                              </span>
                            </div>
                            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                              {formatOptionalText(role.description)}
                            </p>
                            <p className="text-xs font-mono-code mt-1 truncate" title={role.id} style={{ color: 'var(--text-tertiary)' }}>
                              {role.id}
                            </p>
                          </div>

                          {isActiveRole ? (
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedPermId(null);
                                onNavigateAccess({ mode: 'roles', roleId: role.id, userId: '' });
                              }}
                              className="pressable btn-secondary inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                            >
                              <span>Edit in Role Management</span>
                              <ArrowUpRight className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                            </button>
                          ) : (
                            <StatusBadge variant="neutral">Inactive role (read-only)</StatusBadge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Effective Users via Active Roles */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Effective Users via Active Roles ({effectiveUsers.length})
                </h4>
                {effectiveUsers.length === 0 ? (
                  <p
                    className="text-sm p-4 rounded-xl"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    No active users currently inherit this permission.
                  </p>
                ) : (
                  <div
                    className="rounded-xl border divide-y overflow-hidden"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-separator)',
                    }}
                  >
                    {effectiveUsers.map((entry) => (
                      <div
                        key={entry.user_id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs font-mono-code truncate" title={entry.user_id} style={{ color: 'var(--text-primary)' }}>
                            {entry.user_id}
                          </p>
                          <div className="flex items-center gap-2 flex-wrap">
                            {entry.roles.map((r) => (
                              <StatusBadge key={r.id} variant="neutral">
                                {r.name}
                              </StatusBadge>
                            ))}
                            <span
                              className="text-xs tabular-nums"
                              title={entry.assigned_at}
                              style={{ color: 'var(--text-tertiary)' }}
                            >
                              Assigned {formatIsoTimestamp(entry.assigned_at)}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedPermId(null);
                            onNavigateAccess({ mode: 'users', roleId: '', userId: entry.user_id });
                          }}
                          className="pressable btn-secondary inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                        >
                          <span>Manage User</span>
                          <ArrowUpRight className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </ResponsiveModal>
    </div>
  );
};

/* ============================================================================
 * 8. USER-ORIENTED PANEL (Non-Admin / Read-Only Shell & Permissions View)
 * - Clean single-header shell (no admin sidebar or services management UI)
 * - Strictly PermissionRead fields only; zero risk/method heuristics
 * - Graceful "Signed In" fallback when user lacks permission-list access
 * ============================================================================ */

const UserPanel = ({
  user,
  theme,
  onToggleTheme,
  onSignOut,
  permissionsProvider,
  onCopy,
  onRefresh,
  toast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [inspectedPermId, setInspectedPermId] = useState(null);
  const [copiedKeyId, setCopiedKeyId] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const snapshot = useMemo(() => permissionsProvider.getSnapshot(), [permissionsProvider]);
  const availablePermissions = snapshot.permissions;
  const availableServices = snapshot.services;
  const hasServices = permissionsProvider.canListServices && availableServices.length > 0;

  const serviceById = useMemo(() => {
    const map = {};
    availableServices.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [availableServices]);

  const activeCount = useMemo(
    () => availablePermissions.filter((p) => p.is_active).length,
    [availablePermissions]
  );
  const inactiveCount = availablePermissions.length - activeCount;

  const filteredPermissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availablePermissions.filter((p) => {
      const svc = serviceById[p.service_id];
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && p.is_active) ||
        (statusFilter === 'inactive' && !p.is_active);
      const matchesService = !hasServices || serviceFilter === 'all' || p.service_id === serviceFilter;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (hasServices &&
          ((svc?.name || '').toLowerCase().includes(q) ||
            (svc?.identifier || '').toLowerCase().includes(q)));

      return matchesStatus && matchesService && matchesSearch;
    });
  }, [availablePermissions, serviceById, hasServices, searchQuery, statusFilter, serviceFilter]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    (hasServices && serviceFilter !== 'all');

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setServiceFilter('all');
  };

  const inspectedPerm = useMemo(
    () => availablePermissions.find((p) => p.id === inspectedPermId) || null,
    [availablePermissions, inspectedPermId]
  );

  const handleCopyKey = (perm, e) => {
    if (e) e.stopPropagation();
    copyToClipboard(perm.name);
    setCopiedKeyId(perm.id);
    if (onCopy) onCopy(perm.name);
    setTimeout(() => setCopiedKeyId((prev) => (prev === perm.id ? null : prev)), 1600);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      if (onRefresh) onRefresh();
    }, 300);
  };

  return (
    <div
      data-theme={theme}
      className="min-h-[100dvh] flex flex-col"
      style={{
        backgroundColor: 'var(--bg-base)',
        color: 'var(--text-primary)',
      }}
    >
      <DesignSystemStyles />

      {/* Clean Single-Row Top Header — Zero Admin Chrome */}
      <header
        className="sticky top-0 z-20 glass-chrome safe-top border-b"
        style={{ borderColor: 'var(--border-separator)' }}
      >
        <div className="h-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
              }}
            >
              <Shield className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-4 tracking-tight truncate">
                Access Control
              </p>
              <p className="text-xs mt-1 truncate" style={{ color: 'var(--text-tertiary)' }}>
                {permissionsProvider.canListPermissions ? 'Permissions View' : 'Account Session'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="pressable btn-secondary inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl cursor-pointer shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
              ) : (
                <Moon className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
              )}
            </button>

            {/* Signed-In User Badge (Real login/JWT info only) */}
            <div
              className="hidden sm:flex items-center gap-2 h-10 px-3 rounded-xl border min-w-0 max-w-[240px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-separator)',
              }}
            >
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                }}
              >
                <User className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
              </div>
              <div className="leading-tight min-w-0">
                <p
                  className="text-xs font-semibold truncate"
                  title={user?.name || user?.email || 'Authenticated Session'}
                  style={{ color: 'var(--text-primary)' }}
                >
                  {user?.name || user?.email || 'Authenticated Session'}
                </p>
                <p
                  className="text-xs font-mono-code truncate"
                  title={user?.id || 'Token Session'}
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  {user?.id ? shortUuid(user.id) : 'Token Session'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="pressable btn-secondary inline-flex items-center justify-center gap-2 min-h-[44px] sm:h-10 px-3 sm:px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {!permissionsProvider.canListPermissions ? (
          /* Graceful Basic User State (No 403 Error Wall) */
          <div className="max-w-[520px] mx-auto py-8 sm:py-16">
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
                  You are signed in to the Access Control Console. Your account does not currently
                  include permission catalog viewing access.
                </p>
              </div>

              <div
                className="rounded-xl p-4 space-y-3"
                style={{ backgroundColor: 'var(--bg-elevated)' }}
              >
                {user?.name && (
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span style={{ color: 'var(--text-tertiary)' }}>Name</span>
                    <span className="font-medium truncate" title={user.name}>
                      {user.name}
                    </span>
                  </div>
                )}
                {user?.email && (
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span style={{ color: 'var(--text-tertiary)' }}>Email</span>
                    <span className="font-medium truncate" title={user.email}>
                      {user.email}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span style={{ color: 'var(--text-tertiary)' }}>Account ID</span>
                  {user?.id ? (
                    <CopyChip
                      value={user.id}
                      displayValue={shortUuid(user.id)}
                      onCopy={onCopy}
                      label="Copy account UUID"
                    />
                  ) : (
                    <span className="font-mono-code text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Token Session
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onSignOut}
                  className="pressable btn-primary inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Read-Only User Permissions View */
          <div className="space-y-6">
            <PageHeader
              title="My Permissions"
              badge={
                <StatusBadge variant="neutral" icon={Lock}>
                  Read-Only
                </StatusBadge>
              }
              description="Browse synchronized permission keys, lifecycle status, and metadata available to your account."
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

            {/* Clean 3-Card Status Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  label: 'Total Permissions',
                  value: availablePermissions.length,
                  desc: 'Show all available permissions',
                  filterVal: 'all',
                },
                {
                  label: 'Active Permissions',
                  value: activeCount,
                  desc: 'Currently active definitions',
                  filterVal: 'active',
                },
                {
                  label: 'Inactive Permissions',
                  value: inactiveCount,
                  desc: 'Inactive or deprecated entries',
                  filterVal: 'inactive',
                },
              ].map((card) => {
                const isSelected = statusFilter === card.filterVal;
                return (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() => setStatusFilter(card.filterVal)}
                    className="pressable card-clickable rounded-2xl border p-4 text-left cursor-pointer min-w-0"
                    style={{
                      backgroundColor: isSelected ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                      borderColor: isSelected ? 'var(--border-strong)' : 'var(--border-separator)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <p className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
                      {card.label}
                    </p>
                    <p
                      className="tabular-nums text-2xl font-semibold leading-tight mt-2"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {card.value}
                    </p>
                    <p className="text-xs mt-1 truncate" title={card.desc} style={{ color: 'var(--text-tertiary)' }}>
                      {card.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Search & Filter Bar (Service filter rendered ONLY when service metadata is available) */}
            <div
              className="rounded-2xl border p-4 space-y-4"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-separator)',
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="flex-1 min-w-0 space-y-2">
                  <label
                    htmlFor="user-perm-search"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Search Permissions
                  </label>
                  <div className="relative">
                    <Search
                      className="w-4 h-4 shrink-0 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={ICON_STROKE}
                      style={{ color: 'var(--text-tertiary)' }}
                      aria-hidden="true"
                    />
                    <input
                      id="user-perm-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by permission key, description, or UUID..."
                      className="input-control w-full min-h-[44px] sm:h-10 pl-9 pr-3 rounded-xl text-[16px] sm:text-sm"
                    />
                  </div>
                </div>

                {hasServices && (
                  <div className="sm:w-[224px] space-y-2">
                    <label
                      htmlFor="user-perm-service"
                      className="block text-xs font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Service
                    </label>
                    <Select
                      id="user-perm-service"
                      value={serviceFilter}
                      onChange={(e) => setServiceFilter(e.target.value)}
                    >
                      <option value="all">All Services</option>
                      {availableServices.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}

                <div className="sm:w-[180px] space-y-2">
                  <label
                    htmlFor="user-perm-status"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Status
                  </label>
                  <Select
                    id="user-perm-status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                </div>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div
                className="flex items-center justify-between pt-3 border-t text-xs"
                style={{ borderColor: 'var(--border-separator)' }}
              >
                <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  Showing{' '}
                  <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {filteredPermissions.length}
                  </strong>{' '}
                  of{' '}
                  <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {availablePermissions.length}
                  </strong>{' '}
                  permissions
                </span>
              </div>
            </div>

            {/* Loading / Empty / Responsive List */}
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
                onAction={clearFilters}
              />
            ) : (
              <>
                {/* Desktop Read-Only Table (Strictly PermissionRead fields) */}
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
                          className="border-b"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-separator)',
                          }}
                        >
                          <th className="py-3 px-4 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                            Permission Key &amp; Description
                          </th>
                          {hasServices && (
                            <th className="py-3 px-4 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                              Service
                            </th>
                          )}
                          <th className="py-3 px-4 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                            Status
                          </th>
                          <th className="py-3 px-4 text-xs font-medium text-right" style={{ color: 'var(--text-secondary)' }}>
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: 'var(--border-separator)' }}>
                        {filteredPermissions.map((perm) => {
                          const svc = serviceById[perm.service_id];
                          const desc = formatOptionalText(perm.description);

                          return (
                            <tr key={perm.id} className="table-row-hover">
                              <td className="py-4 px-4 align-top max-w-[480px]">
                                <div className="min-w-0">
                                  <span
                                    className="text-sm font-semibold font-mono-code wrap-anywhere"
                                    style={{ color: 'var(--text-primary)' }}
                                  >
                                    {perm.name}
                                  </span>
                                  <p
                                    className="text-sm leading-normal mt-1 line-clamp-2"
                                    title={desc}
                                    style={{ color: 'var(--text-secondary)' }}
                                  >
                                    {desc}
                                  </p>
                                </div>
                              </td>
                              {hasServices && (
                                <td className="py-4 px-4 align-top max-w-[200px]">
                                  <p className="text-sm font-medium truncate" title={svc?.name || perm.service_id}>
                                    {svc?.name || shortUuid(perm.service_id)}
                                  </p>
                                  {svc?.identifier && (
                                    <p className="text-xs font-mono-code truncate mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                                      {svc.identifier}
                                    </p>
                                  )}
                                </td>
                              )}
                              <td className="py-4 px-4 align-top">
                                <StatusBadge variant={perm.is_active ? 'success' : 'danger'} dot>
                                  {perm.is_active ? 'Active' : 'Inactive'}
                                </StatusBadge>
                              </td>
                              <td className="py-4 px-4 text-right align-top">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={(e) => handleCopyKey(perm, e)}
                                    className="pressable btn-subtle inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer"
                                  >
                                    {copiedKeyId === perm.id ? (
                                      <Check className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                                    ) : (
                                      <Copy className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                                    )}
                                    <span>{copiedKeyId === perm.id ? 'Copied' : 'Copy Key'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setInspectedPermId(perm.id)}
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

                {/* Mobile Cards */}
                <div className="md:hidden space-y-4">
                  {filteredPermissions.map((perm) => {
                    const svc = serviceById[perm.service_id];
                    const desc = formatOptionalText(perm.description);

                    return (
                      <div
                        key={perm.id}
                        className="rounded-2xl border p-4 space-y-3"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-separator)',
                          boxShadow: 'var(--shadow-card)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold font-mono-code wrap-anywhere" style={{ color: 'var(--text-primary)' }}>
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
                          <StatusBadge variant={perm.is_active ? 'success' : 'danger'} dot>
                            {perm.is_active ? 'Active' : 'Inactive'}
                          </StatusBadge>
                        </div>

                        {hasServices && svc && (
                          <p className="text-xs truncate" style={{ color: 'var(--text-tertiary)' }}>
                            {svc.name} <span className="font-mono-code">({svc.identifier})</span>
                          </p>
                        )}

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
                            onClick={() => setInspectedPermId(perm.id)}
                            className="pressable btn-secondary flex-1 min-h-[44px] px-3 rounded-xl text-sm font-semibold cursor-pointer"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Read-Only Permission Details Sheet (Zero Admin Actions) */}
            <ResponsiveModal
              open={!!inspectedPerm}
              onClose={() => setInspectedPermId(null)}
              title="Permission Details"
              subtitle="Read-only permission record."
              maxWidth="560px"
              footer={
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setInspectedPermId(null)}
                    className="pressable btn-primary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              }
            >
              {inspectedPerm && (() => {
                const svc = hasServices ? serviceById[inspectedPerm.service_id] : null;
                const grantingRoles = permissionsProvider.getGrantingRoles(inspectedPerm.id);

                return (
                  <div className="space-y-6">
                    <div
                      className="rounded-xl p-4 space-y-3"
                      style={{ backgroundColor: 'var(--bg-elevated)' }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                            Canonical Permission Key
                          </p>
                          <p className="text-base font-semibold font-mono-code wrap-anywhere mt-1" style={{ color: 'var(--text-primary)' }}>
                            {inspectedPerm.name}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleCopyKey(inspectedPerm, e)}
                          className="pressable btn-secondary inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                        >
                          {copiedKeyId === inspectedPerm.id ? (
                            <Check className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                          ) : (
                            <Copy className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                          )}
                          <span>{copiedKeyId === inspectedPerm.id ? 'Copied' : 'Copy Key'}</span>
                        </button>
                      </div>

                      <div>
                        <StatusBadge variant={inspectedPerm.is_active ? 'success' : 'danger'} dot>
                          {inspectedPerm.is_active ? 'Active' : 'Inactive'}
                        </StatusBadge>
                      </div>

                      <div className="pt-3 border-t space-y-3 text-sm" style={{ borderColor: 'var(--border-separator)' }}>
                        <div>
                          <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                            Description
                          </p>
                          <p className="mt-1 leading-normal" style={{ color: 'var(--text-primary)' }}>
                            {formatOptionalText(inspectedPerm.description)}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="min-w-0">
                            <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                              Permission UUID
                            </p>
                            <div className="mt-1">
                              <CopyChip
                                value={inspectedPerm.id}
                                displayValue={shortUuid(inspectedPerm.id)}
                                onCopy={onCopy}
                                label="Copy permission UUID"
                              />
                            </div>
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>
                              Service
                            </p>
                            <div className="mt-1 space-y-1">
                              {svc && (
                                <p className="text-sm font-semibold truncate" title={svc.name}>
                                  {svc.name}{' '}
                                  <span className="text-xs font-mono-code font-normal" style={{ color: 'var(--text-tertiary)' }}>
                                    ({svc.identifier})
                                  </span>
                                </p>
                              )}
                              <CopyChip
                                value={inspectedPerm.service_id}
                                displayValue={shortUuid(inspectedPerm.service_id)}
                                onCopy={onCopy}
                                label="Copy service UUID"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Metadata JSON — rendered ONLY when non-null */}
                    {inspectedPerm.metadata_json !== null && inspectedPerm.metadata_json !== undefined && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                          Metadata JSON
                        </h4>
                        <pre
                          className="rounded-xl border p-4 text-xs font-mono-code overflow-x-auto"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-separator)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {JSON.stringify(inspectedPerm.metadata_json, null, 2)}
                        </pre>
                      </div>
                    )}

                    {/* Granting Roles — rendered ONLY when available without 403, strictly read-only */}
                    {Array.isArray(grantingRoles) && grantingRoles.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                          Granting Roles ({grantingRoles.length})
                        </h4>
                        <div
                          className="rounded-xl border divide-y overflow-hidden"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border-separator)',
                          }}
                        >
                          {grantingRoles.map((role) => {
                            const isActiveRole = role.is_active && role.deleted_at === null;
                            return (
                              <div key={role.id} className="p-4 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                                    {role.name}
                                  </span>
                                  <StatusBadge variant={isActiveRole ? 'success' : 'danger'} dot>
                                    {isActiveRole ? 'Active' : 'Inactive'}
                                  </StatusBadge>
                                </div>
                                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                  {formatOptionalText(role.description)}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </ResponsiveModal>
          </div>
        )}
      </main>

      {/* Floating Toast */}
      {toast && (
        <div className="fixed top-[72px] right-4 z-50 animate-sheet pointer-events-none">
          <div
            className="inline-flex items-center gap-2 px-4 h-10 rounded-full border text-sm font-medium"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <Check className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 9. ROOT APP SHELL (`AdminLayout` + `AdminSidebar` + `Breadcrumbs` + Auth Guard)
 * ============================================================================ */

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [user, setUser] = useState({ id: CURRENT_USER_ID, email: CURRENT_USER_EMAIL });
  const [route, setRoute] = useState('/roles');
  const [accessParams, setAccessParams] = useState({ mode: 'roles', roleId: '', userId: '' });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [roles, setRoles] = useState(INITIAL_ROLES);
  const [permissions] = useState(INITIAL_PERMISSIONS);
  const [services] = useState(INITIAL_SERVICES);
  const [rolePermissions, setRolePermissions] = useState(INITIAL_ROLE_PERMISSIONS);
  const [userRoles, setUserRoles] = useState(INITIAL_USER_ROLES);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const showToast = useCallback((message) => {
    setToast(message);
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, []);

  const permById = useMemo(() => {
    const map = {};
    permissions.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [permissions]);

  // Mirrors GET /access-control/roles/{role_id}/permissions (includes inactive permission records)
  const getRolePermissions = useCallback(
    (roleId) => (rolePermissions[roleId] || []).map((pid) => permById[pid]).filter(Boolean),
    [rolePermissions, permById]
  );

  // Mirrors GET /access-control/permissions/{permission_id}/roles (used only in PermissionInspectorSheet)
  const getPermissionRoles = useCallback(
    (permId) => roles.filter((r) => (rolePermissions[r.id] || []).includes(permId)),
    [roles, rolePermissions]
  );

  const currentUserAssignment = useMemo(
    () => (user?.id ? userRoles.find((ur) => ur.user_id === user.id) || null : null),
    [user, userRoles]
  );

  // Derive signed-in user capabilities strictly from their assigned active role's active permissions
  const userCapabilities = useMemo(() => {
    if (!currentUserAssignment) {
      return {
        hasAdminAccess: false,
        canListPermissions: false,
        canListServices: false,
        canListPermissionRoles: false,
      };
    }
    const grantedNames = new Set(
      getRolePermissions(currentUserAssignment.role_id)
        .filter((p) => p.is_active)
        .map((p) => p.name)
    );
    const hasAdminAccess =
      grantedNames.has(ACM_PERMISSIONS.ROLE_LIST) ||
      grantedNames.has(ACM_PERMISSIONS.USER_ROLE_READ) ||
      grantedNames.has(ACM_PERMISSIONS.ROLE_USERS_LIST);

    return {
      hasAdminAccess,
      canListPermissions: grantedNames.has(ACM_PERMISSIONS.PERMISSION_LIST),
      canListServices: grantedNames.has(ACM_PERMISSIONS.SERVICE_LIST),
      canListPermissionRoles: grantedNames.has(ACM_PERMISSIONS.PERMISSION_ROLES_LIST),
    };
  }, [currentUserAssignment, getRolePermissions]);

  const userPermissionsProvider = useMemo(
    () =>
      createUserPermissionsProvider({
        capabilities: userCapabilities,
        permissions,
        services,
        getPermissionRoles,
      }),
    [userCapabilities, permissions, services, getPermissionRoles]
  );

  const navigateToAccess = useCallback(({ mode = 'roles', roleId = '', userId = '' }) => {
    setAccessParams({ mode, roleId, userId });
    setRoute('/access');
    setMobileMenuOpen(false);
  }, []);

  /* --- Mutations --- */
  const handleCreateRole = ({ name, description }) => {
    const created = { id: generateUuid(), name, description, is_active: true, deleted_at: null };
    setRoles((prev) => [created, ...prev]);
    setRolePermissions((prev) => ({ ...prev, [created.id]: [] }));
    showToast(`Created role "${created.name}"`);
  };

  const handleUpdateRole = (roleId, { name, description }) => {
    setRoles((prev) => prev.map((r) => (r.id === roleId ? { ...r, name, description } : r)));
    showToast(`Updated role "${name}"`);
  };

  const handleCloneRole = (sourceRoleId, { name, description }) => {
    const cloned = { id: generateUuid(), name, description, is_active: true, deleted_at: null };
    const sourcePerms = [...(rolePermissions[sourceRoleId] || [])];
    setRoles((prev) => [cloned, ...prev]);
    setRolePermissions((prev) => ({ ...prev, [cloned.id]: sourcePerms }));
    showToast(`Cloned "${cloned.name}" with ${sourcePerms.length} permissions`);
  };

  const handleDeleteRole = (roleId) => {
    if (userRoles.some((ur) => ur.role_id === roleId)) {
      showToast('Cannot delete a role while users are assigned to it');
      return;
    }
    const targetName = roles.find((r) => r.id === roleId)?.name || 'Role';
    const nowIso = new Date().toISOString();
    setRoles((prev) =>
      prev.map((r) => (r.id === roleId ? { ...r, is_active: false, deleted_at: nowIso } : r))
    );
    showToast(`Deleted role "${targetName}"`);
  };

  const handleSaveRolePermissions = (roleId, nextPermIds, diff) => {
    setRolePermissions((prev) => ({ ...prev, [roleId]: [...nextPermIds] }));
    showToast(`Saved permissions (+${diff.added.length} granted, -${diff.removed.length} revoked)`);
  };

  const handleAssignUserRole = (userId, roleId) => {
    const record = { user_id: userId, role_id: roleId, assigned_at: new Date().toISOString() };
    setUserRoles((prev) => {
      const exists = prev.some((ur) => ur.user_id === userId);
      return exists ? prev.map((ur) => (ur.user_id === userId ? record : ur)) : [record, ...prev];
    });
    const roleName = roles.find((r) => r.id === roleId)?.name || shortUuid(roleId);
    showToast(`Assigned ${shortUuid(userId)} to ${roleName}`);
  };

  const handleRemoveUserRole = (userId) => {
    setUserRoles((prev) => prev.filter((ur) => ur.user_id !== userId));
    showToast(`Removed role assignment for ${shortUuid(userId)}`);
  };

  if (!user) {
    return (
      <LoginPage
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onSignIn={(nextUser) => {
          setUser(nextUser);
          setRoute('/roles');
          showToast('Signed in to Access Control Console');
        }}
      />
    );
  }

  // Route non-admin users straight to the dedicated read-only User Panel (no 403 wall / no admin chrome)
  if (!userCapabilities.hasAdminAccess) {
    return (
      <UserPanel
        user={user}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onSignOut={() => {
          setUser(null);
          setMobileMenuOpen(false);
        }}
        permissionsProvider={userPermissionsProvider}
        onCopy={(v) => showToast(`Copied ${v}`)}
        onRefresh={() => showToast('Permissions refreshed')}
        toast={toast}
      />
    );
  }

  const navLinks = [
    { path: '/roles', label: 'Roles & Creation', icon: Shield },
    { path: '/access', label: 'Users & Access', icon: UserCheck },
    { path: '/permissions', label: 'Permissions Catalog', icon: KeyRound },
  ];

  const routeLabelMap = {
    '/roles': 'Roles & Creation',
    '/access': 'Users & Access',
    '/permissions': 'Permissions Catalog',
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full">
      <div
        className="h-16 px-4 flex items-center justify-between gap-2 border-b shrink-0"
        style={{ borderColor: 'var(--border-separator)' }}
      >
        <button
          type="button"
          onClick={() => {
            setRoute('/roles');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-3 text-left cursor-pointer min-w-0"
        >
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            <Shield className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-4 tracking-tight truncate">Access Control</p>
            <p className="text-xs mt-1 truncate" style={{ color: 'var(--text-tertiary)' }}>
              RBAC Console
            </p>
          </div>
        </button>

        {isMobile && (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="pressable btn-subtle min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Workspace Navigation">
        <p
          className="px-3 pt-2 pb-2 text-xs font-medium"
          style={{ color: 'var(--text-tertiary)' }}
        >
          Workspace
        </p>
        {navLinks.map((item) => {
          const Icon = item.icon;
          const isActive = route === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => {
                setRoute(item.path);
                setMobileMenuOpen(false);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`pressable w-full flex items-center gap-3 px-3 min-h-[44px] sm:h-10 rounded-xl text-sm font-medium cursor-pointer ${
                isActive ? '' : 'btn-ghost'
              }`}
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-separator)',
                    }
                  : undefined
              }
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Sidebar Footer Actions */}
      <div className="p-3 space-y-2 border-t shrink-0" style={{ borderColor: 'var(--border-separator)' }}>
        <button
          type="button"
          onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          className="pressable btn-subtle w-full flex items-center gap-3 px-3 min-h-[44px] sm:h-10 rounded-xl text-sm font-medium cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
          ) : (
            <Moon className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
          )}
          <span className="truncate">{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setUser(null);
            setMobileMenuOpen(false);
          }}
          className="pressable btn-danger w-full flex items-center gap-3 px-3 min-h-[44px] sm:h-10 rounded-xl text-sm font-medium cursor-pointer"
        >
          <LogOut className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
          <span className="truncate">Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      data-theme={theme}
      className="min-h-[100dvh] flex flex-col lg:flex-row"
      style={{
        backgroundColor: 'var(--bg-base)',
        color: 'var(--text-primary)',
      }}
    >
      <DesignSystemStyles />

      {/* DESKTOP SIDEBAR */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-[256px] lg:fixed lg:inset-y-0 lg:left-0 border-r z-30"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
        }}
      >
        <SidebarContent />
      </aside>

      {/* MOBILE DRAWER SIDEBAR */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex animate-fade">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[4px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative z-10 w-[280px] max-w-[85vw] h-full border-r"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-separator)',
            }}
          >
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <div className="flex-1 flex flex-col lg:pl-[256px] min-w-0">
        {/* TOP CONTROL BAR + BREADCRUMBS (Aligned 64px Height & max-w-7xl Container) */}
        <header
          className="sticky top-0 z-20 glass-chrome safe-top border-b"
          style={{ borderColor: 'var(--border-separator)' }}
        >
          <div className="h-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden pressable btn-secondary inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-1 rounded-xl cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
              </button>

              <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0 text-sm">
                <button
                  type="button"
                  onClick={() => setRoute('/roles')}
                  className="hidden sm:inline font-medium hover:underline cursor-pointer shrink-0"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  Access Control
                </button>
                <ChevronRight
                  className="hidden sm:inline w-4 h-4 shrink-0"
                  strokeWidth={ICON_STROKE}
                  style={{ color: 'var(--text-tertiary)' }}
                  aria-hidden="true"
                />
                <span className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {routeLabelMap[route] || 'Page Unavailable'}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-3 shrink-0 min-w-0">
              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="pressable btn-secondary inline-flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl cursor-pointer shrink-0"
              >
                {theme === 'dark' ? (
                  <Sun className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                ) : (
                  <Moon className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                )}
              </button>

              {/* Signed-in User Badge */}
              <div
                className="flex items-center gap-2 h-10 px-3 rounded-xl border min-w-0 max-w-[180px] sm:max-w-[240px]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-separator)',
                }}
              >
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <User className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
                </div>
                <div className="leading-tight min-w-0">
                  <p
                    className="text-xs font-semibold truncate"
                    title={user?.email || 'Authenticated Session'}
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {user?.email || 'Authenticated Session'}
                  </p>
                  <p
                    className="text-xs font-mono-code truncate"
                    title={user?.id || 'Token Session'}
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    {user?.id ? shortUuid(user.id) : 'Token Session'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {(() => {
            switch (route) {
              case '/roles':
                return (
                  <RolesPage
                    roles={roles}
                    services={services}
                    getRolePermissions={getRolePermissions}
                    userRoles={userRoles}
                    onCreateRole={handleCreateRole}
                    onUpdateRole={handleUpdateRole}
                    onCloneRole={handleCloneRole}
                    onDeleteRole={handleDeleteRole}
                    onNavigateAccess={navigateToAccess}
                    onCopy={(v) => showToast(`Copied ${shortUuid(v)}`)}
                  />
                );
              case '/access':
                return (
                  <AccessPage
                    mode={accessParams.mode}
                    selectedRoleId={accessParams.roleId}
                    selectedUserId={accessParams.userId}
                    onChangeMode={(m) => setAccessParams((p) => ({ ...p, mode: m }))}
                    onSelectRole={(rid) => setAccessParams((p) => ({ ...p, roleId: rid }))}
                    onSelectUser={(uid) => setAccessParams((p) => ({ ...p, userId: uid }))}
                    roles={roles}
                    permissions={permissions}
                    services={services}
                    getRolePermissions={getRolePermissions}
                    userRoles={userRoles}
                    currentUserId={user?.id || ''}
                    currentUserRoleId={currentUserAssignment?.role_id || null}
                    onSaveRolePermissions={handleSaveRolePermissions}
                    onAssignUserRole={handleAssignUserRole}
                    onRemoveUserRole={handleRemoveUserRole}
                    onCopy={(v) => showToast(`Copied ${shortUuid(v)}`)}
                  />
                );
              case '/permissions':
                return (
                  <PermissionsPage
                    roles={roles}
                    services={services}
                    permissions={permissions}
                    getRolePermissions={getRolePermissions}
                    getPermissionRoles={getPermissionRoles}
                    userRoles={userRoles}
                    onNavigateAccess={navigateToAccess}
                    onCopy={(v) => showToast(`Copied ${v}`)}
                    onRefresh={() => showToast('Permissions catalog refreshed')}
                  />
                );
              default:
                return (
                  <div className="max-w-[460px] mx-auto py-16 text-center space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
                      404 — Route Not Found
                    </p>
                    <h1 className="text-2xl font-semibold">Page Unavailable</h1>
                    <p className="text-sm leading-normal" style={{ color: 'var(--text-secondary)' }}>
                      The requested route does not exist in the Access Control console. Return to a
                      verified workspace view.
                    </p>
                    <button
                      type="button"
                      onClick={() => setRoute('/roles')}
                      className="pressable btn-primary mt-2 min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
                    >
                      Back to Roles
                    </button>
                  </div>
                );
            }
          })()}
        </main>
      </div>

      {/* FLOATING TOAST */}
      {toast && (
        <div className="fixed top-[72px] right-4 z-50 animate-sheet pointer-events-none">
          <div
            className="inline-flex items-center gap-2 px-4 h-10 rounded-full border text-sm font-medium"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <Check className="w-4 h-4 shrink-0" strokeWidth={ICON_STROKE} aria-hidden="true" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}