import axiosClient from './axiosClient';

const DEFAULT_AUTH_BASE_URL = import.meta.env.DEV
  ? ''
  : 'https://auth-1-k5wy.onrender.com';

const AUTH_BASE_URL =
  import.meta.env.VITE_AUTH_BASE_URL || DEFAULT_AUTH_BASE_URL;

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
 * Register a new user via the Auth service (POST /auth/register).
 * @param {{ full_name: string, email: string, password: string }} payload
 * @returns {Promise<Object>}
 */
export const registerAuthUser = (payload) =>
  axiosClient.post('/auth/register', payload, {
    baseURL: AUTH_BASE_URL,
  });

/**
 * Verify a user's email with a 6-character OTP (POST /auth/verify-email).
 * @param {{ email: string, otp: string }} payload
 * @returns {Promise<Object>}
 */
export const verifyAuthEmail = (payload) =>
  axiosClient.post('/auth/verify-email', payload, {
    baseURL: AUTH_BASE_URL,
  });

/**
 * Resend the verification OTP for an email address (POST /auth/resend-otp).
 * @param {{ email: string }} payload
 * @returns {Promise<Object>}
 */
export const resendAuthOtp = (payload) =>
  axiosClient.post('/auth/resend-otp', payload, {
    baseURL: AUTH_BASE_URL,
  });
