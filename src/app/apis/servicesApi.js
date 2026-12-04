import axiosClient from './axiosClient';

/**
 * List active services.
 * @param {{ skipErrorToast?: boolean }} [options]
 * @returns {Promise<Array>}
 */
export const getServices = (options = {}) =>
  axiosClient.get('/access-control/services', {
    skipErrorToast: Boolean(options?.skipErrorToast),
  });

/**
 * Get one active service by ID.
 * @param {string} serviceId
 * @returns {Promise<Object>}
 */
export const getService = (serviceId) =>
  axiosClient.get(`/access-control/services/${serviceId}`);

/**
 * Register a new service or reactivate/update an existing identifier.
 * @param {{ identifier: string, name: string, description?: string|null, permission_config_path: string }} payload
 * @returns {Promise<Object>}
 */
export const registerService = (payload) =>
  axiosClient.post('/access-control/services', payload);

/**
 * Update service metadata and/or permission_config_path.
 * @param {string} serviceId
 * @param {{ name?: string, description?: string|null, permission_config_path?: string }} payload
 * @returns {Promise<Object>}
 */
export const updateService = (serviceId, payload) =>
  axiosClient.patch(`/access-control/services/${serviceId}`, payload);

/**
 * Activate or deactivate a service.
 * @param {string} serviceId
 * @param {boolean} active
 * @returns {Promise<Object>}
 */
export const setServiceActive = (serviceId, active) =>
  axiosClient.patch(`/access-control/services/${serviceId}/active`, {
    active,
  });

/**
 * List permissions owned by a service.
 * @param {string} serviceId
 * @param {{ active?: boolean }} [params]
 * @returns {Promise<Array>}
 */
export const getServicePermissions = (serviceId, params = {}) => {
  const queryParams = {};

  if (
    params?.active !== undefined &&
    params?.active !== null &&
    params?.active !== ''
  ) {
    queryParams.active = params.active;
  }

  return axiosClient.get(`/access-control/services/${serviceId}/permissions`, {
    params: queryParams,
  });
};

/**
 * Synchronize permissions from the service's trusted Python config file.
 * @param {string} serviceId
 * @returns {Promise<Array>}
 */
export const synchronizeService = (serviceId) =>
  axiosClient.post(`/access-control/services/${serviceId}/synchronize`);
