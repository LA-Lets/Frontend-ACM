export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const SERVICE_IDENTIFIER_REGEX = /^[a-z0-9][a-z0-9_-]*$/;

export const ICON_STROKE = 1.75;

/**
 * Exact granular ACM permission keys defined in api_contract.md.
 */
export const ACM_PERMISSIONS = {
  ROLE_CREATE: 'access_control.role.create',
  ROLE_LIST: 'access_control.role.list',
  ROLE_UPDATE: 'access_control.role.update',
  ROLE_CLONE: 'access_control.role.clone',
  ROLE_DELETE: 'access_control.role.delete',
  ROLE_PERMISSION_ASSIGN: 'access_control.role.permission.assign',
  ROLE_PERMISSION_REMOVE: 'access_control.role.permission.remove',
  ROLE_PERMISSIONS_LIST: 'access_control.role.permissions.list',
  USER_ROLE_ASSIGN: 'access_control.user_role.assign',
  USER_ROLE_READ: 'access_control.user_role.read',
  USER_ROLE_REMOVE: 'access_control.user_role.remove',
  ROLE_USERS_LIST: 'access_control.role.users.list',
  PERMISSION_LIST: 'access_control.permission.list',
  PERMISSION_READ: 'access_control.permission.read',
  PERMISSION_ROLES_LIST: 'access_control.permission.roles.list',
  SERVICE_CREATE: 'access_control.service.create',
  SERVICE_LIST: 'access_control.service.list',
  SERVICE_READ: 'access_control.service.read',
  SERVICE_UPDATE: 'access_control.service.update',
  SERVICE_ACTIVE_UPDATE: 'access_control.service.active.update',
  SERVICE_PERMISSIONS_LIST: 'access_control.service.permissions.list',
  SERVICE_PERMISSIONS_SYNCHRONIZE: 'access_control.service.permissions.synchronize',
};

/**
 * Validate whether a value matches standard UUID format.
 * @param {string|null|undefined} value
 * @returns {boolean}
 */
export const isValidUuid = (value) => UUID_REGEX.test(String(value || '').trim());

/**
 * Truncate a UUID cleanly to 8...4 characters for compact display.
 * @param {string|null|undefined} uuid
 * @returns {string}
 */
export const shortUuid = (uuid) => {
  if (!uuid || typeof uuid !== 'string') {
    return '';
  }
  return uuid.length > 13 ? `${uuid.slice(0, 8)}…${uuid.slice(-4)}` : uuid;
};

/**
 * Format optional string descriptions with a consistent fallback.
 * @param {string|null|undefined} text
 * @param {string} [fallback]
 * @returns {string}
 */
export const formatOptionalText = (text, fallback = 'No description provided') => {
  const cleaned = typeof text === 'string' ? text.trim() : '';
  return cleaned || fallback;
};

/**
 * Format an ISO timestamp via Intl.DateTimeFormat.
 * @param {string|null|undefined} isoString
 * @returns {string}
 */
export const formatIsoTimestamp = (isoString) => {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return String(isoString);
  }
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

/**
 * Copy a string to clipboard safely across secure and fallback contexts.
 * @param {string} value
 * @returns {Promise<boolean>}
 */
export const copyToClipboard = async (value) => {
  if (!value) {
    return false;
  }

  try {
    if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }

    if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const succeeded = document.execCommand('copy');
      document.body.removeChild(textarea);
      return Boolean(succeeded);
    }
  } catch {
    return false;
  }

  return false;
};

/**
 * Extract a human-readable error message from Axios / FastAPI errors.
 * @param {unknown} err
 * @returns {string}
 */
export const extractErrorMessage = (err) => {
  if (!err) {
    return 'An unexpected error occurred.';
  }

  if (typeof err === 'string') {
    return err;
  }

  const detail = err?.data?.detail ?? err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => item?.msg || item?.message)
      .filter(Boolean);
    if (messages.length > 0) {
      return messages.join(', ');
    }
  }

  if (typeof err?.data?.message === 'string' && err.data.message.trim()) {
    return err.data.message;
  }

  if (typeof err?.message === 'string' && err.message.trim()) {
    return err.message;
  }

  return 'An unexpected error occurred.';
};

/**
 * Group PermissionRead[] by owning service_id, attaching ServiceRead when available.
 * Falls back cleanly to shortUuid(serviceId) if service metadata is restricted.
 * @param {Array} permissions
 * @param {Array} services
 * @returns {Array<{ serviceId: string, service: Object, permissions: Array }>}
 */
export const groupPermissionsByService = (permissions = [], services = []) => {
  const serviceMap = new Map();
  for (const service of services) {
    if (service?.id) {
      serviceMap.set(service.id, service);
    }
  }

  const groupsMap = new Map();
  for (const permission of permissions) {
    const serviceId = permission?.service_id || 'unknown';
    if (!groupsMap.has(serviceId)) {
      const matchedService = serviceMap.get(serviceId) || {
        id: serviceId,
        identifier: shortUuid(serviceId) || 'service',
        name: shortUuid(serviceId) || 'Service',
        is_active: true,
      };
      groupsMap.set(serviceId, {
        serviceId,
        service: matchedService,
        permissions: [],
      });
    }
    groupsMap.get(serviceId).permissions.push(permission);
  }

  return Array.from(groupsMap.values()).sort((a, b) =>
    (a.service?.name || '').localeCompare(b.service?.name || ''),
  );
};

/**
 * Safely Base64URL-decode a JWT payload. Returns null for opaque or malformed tokens.
 * @param {string} token
 * @returns {Object|null}
 */
export const decodeJwtPayload = (token) => {
  if (typeof token !== 'string') {
    return null;
  }

  const parts = token.trim().split('.');
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '=',
    );
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const jsonString = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(jsonString);

    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};
