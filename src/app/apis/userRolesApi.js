import axiosClient from './axiosClient';

/**
 * Get the active role assignment for a user (returns null when unassigned).
 * @param {string} userId
 * @param {{ skipErrorToast?: boolean }} [options]
 * @returns {Promise<Object|null>}
 */
export const getUserRole = async (userId, options = {}) => {
  const res = await axiosClient.get(`/access-control/users/${userId}/role`, {
    skipErrorToast: Boolean(options?.skipErrorToast),
  });

  if (res && typeof res === 'object' && 'data' in res && 'status' in res) {
    return res.data;
  }

  return res ?? null;
};

/**
 * Assign or replace a user's single active role.
 * @param {string} userId
 * @param {{ user_id?: string, role_id: string }} payload
 * @returns {Promise<Object>}
 */
export const assignUserRole = (userId, payload) =>
  axiosClient.put(`/access-control/users/${userId}/role`, {
    user_id: payload?.user_id ?? userId,
    role_id: payload?.role_id,
  });

/**
 * Remove a user's role association.
 * @param {string} userId
 * @returns {Promise<void>}
 */
export const removeUserRole = (userId) =>
  axiosClient.delete(`/access-control/users/${userId}/role`);

/**
 * List user assignments for an active role.
 * @param {string} roleId
 * @param {{ skipErrorToast?: boolean }} [options]
 * @returns {Promise<Array>}
 */
export const getRoleUsers = (roleId, options = {}) =>
  axiosClient.get(`/access-control/roles/${roleId}/users`, {
    skipErrorToast: Boolean(options?.skipErrorToast),
  });
