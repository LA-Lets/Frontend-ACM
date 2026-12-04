import axiosClient from './axiosClient';

/**
 * List all active roles.
 * @returns {Promise<Array>}
 */
export const getRoles = (options = {}) =>
  axiosClient.get('/access-control/roles', {
    skipErrorToast: Boolean(options?.skipErrorToast),
  });

/**
 * Create a new active role.
 * @param {{ name: string, description?: string|null }} payload
 * @returns {Promise<Object>}
 */
export const createRole = (payload) =>
  axiosClient.post('/access-control/roles', payload);

/**
 * Update role metadata.
 * @param {string} roleId
 * @param {{ name?: string, description?: string|null }} payload
 * @returns {Promise<Object>}
 */
export const updateRole = (roleId, payload) =>
  axiosClient.patch(`/access-control/roles/${roleId}`, payload);

/**
 * Clone an existing role and its permission assignments.
 * @param {string} roleId
 * @param {{ name: string, description?: string|null }} payload
 * @returns {Promise<Object>}
 */
export const cloneRole = (roleId, payload) =>
  axiosClient.post(`/access-control/roles/${roleId}/clone`, payload);

/**
 * Soft-delete a role (fails with 400 if any user is assigned).
 * @param {string} roleId
 * @returns {Promise<void>}
 */
export const deleteRole = (roleId) =>
  axiosClient.delete(`/access-control/roles/${roleId}`);

/**
 * List permissions assigned to a role, including inactive permission records.
 * @param {string} roleId
 * @param {{ skipErrorToast?: boolean }} [options]
 * @returns {Promise<Array>}
 */
export const getRolePermissions = (roleId, options = {}) =>
  axiosClient.get(`/access-control/roles/${roleId}/permissions`, {
    skipErrorToast: Boolean(options?.skipErrorToast),
  });

/**
 * Assign an active permission to an active role (idempotent).
 * @param {string} roleId
 * @param {string} permissionId
 * @returns {Promise<void>}
 */
export const assignRolePermission = (roleId, permissionId) =>
  axiosClient.put(`/access-control/roles/${roleId}/permissions/${permissionId}`);

/**
 * Remove a permission assignment from a role.
 * @param {string} roleId
 * @param {string} permissionId
 * @returns {Promise<void>}
 */
export const removeRolePermission = (roleId, permissionId) =>
  axiosClient.delete(
    `/access-control/roles/${roleId}/permissions/${permissionId}`,
  );
