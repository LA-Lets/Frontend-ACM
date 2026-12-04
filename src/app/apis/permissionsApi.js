import axiosClient from './axiosClient';

/**
 * List permissions with optional service_id and active filters.
 * @param {{ service_id?: string, active?: boolean, skipErrorToast?: boolean }} [params]
 * @returns {Promise<Array>}
 */
export const getPermissions = (params = {}) => {
  const queryParams = {};

  if (params?.service_id) {
    queryParams.service_id = params.service_id;
  }

  if (
    params?.active !== undefined &&
    params?.active !== null &&
    params?.active !== ''
  ) {
    queryParams.active = params.active;
  }

  return axiosClient.get('/access-control/permissions', {
    params: queryParams,
    skipErrorToast: Boolean(params?.skipErrorToast),
  });
};

/**
 * Get a single permission by ID.
 * @param {string} permissionId
 * @returns {Promise<Object>}
 */
export const getPermission = (permissionId) =>
  axiosClient.get(`/access-control/permissions/${permissionId}`);

/**
 * List roles containing the specified permission (including inactive roles).
 * @param {string} permissionId
 * @param {{ skipErrorToast?: boolean }} [options]
 * @returns {Promise<Array>}
 */
export const getPermissionRoles = (permissionId, options = {}) =>
  axiosClient.get(`/access-control/permissions/${permissionId}/roles`, {
    skipErrorToast: Boolean(options?.skipErrorToast),
  });
