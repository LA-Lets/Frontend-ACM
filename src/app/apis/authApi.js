import axiosClient, { AUTH_BASE_URL } from './axiosClient';

export const loginUser = (payload) =>
  axiosClient.post('/auth/login', payload, {
    baseURL: AUTH_BASE_URL,
    skipAuth: true,
  });

export const refreshAuthToken = () =>
  axiosClient.post('/auth/refresh', null, {
    baseURL: AUTH_BASE_URL,
  });

export const logoutUser = () =>
  axiosClient.post('/auth/logout', null, {
    baseURL: AUTH_BASE_URL,
    skipErrorToast: true,
  });

/**
 * List authenticated users from the Auth service (GET /auth/users).
 * @param {{ skipErrorToast?: boolean }} [options]
 * @returns {Promise<Array<{ user_id: string, username: string, email: string }>>}
 */
export const listAuthUsers = (options = {}) =>
  axiosClient.get('/auth/users', {
    baseURL: AUTH_BASE_URL,
    skipErrorToast: Boolean(options?.skipErrorToast),
  });

/**
 * Change the current user's password (POST /auth/reset-password).
 * @param {{ current_password: string, new_password: string }} payload
 * @returns {Promise<void>}
 */
export const resetPassword = (payload) =>
  axiosClient.post('/auth/reset-password', payload, {
    baseURL: AUTH_BASE_URL,
  });

