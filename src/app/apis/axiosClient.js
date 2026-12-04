import axios from 'axios';
import { toast } from 'react-toastify';
import { useAuthStore } from '../../store/useAuthStore';

const DEFAULT_API_BASE_URL = import.meta.env.DEV
  ? ''
  : 'https://access-control-ty60.onrender.com';

const DEFAULT_AUTH_BASE_URL = import.meta.env.DEV
  ? ''
  : 'https://auth-1-k5wy.onrender.com';

const AUTH_BASE_URL =
  import.meta.env.VITE_AUTH_BASE_URL || DEFAULT_AUTH_BASE_URL;

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL,
  timeout: 45000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let activeRefreshPromise = null;

export const forceSessionLogout = () => {
  const { isAuthenticated, logout } = useAuthStore.getState();
  if (isAuthenticated) {
    toast.error('Session expired. Please log in again.', {
      toastId: 'session-expired',
    });
  }
  logout();
  if (typeof window !== 'undefined' && window.location.pathname !== '/') {
    window.location.href = '/';
  }
};

/**
 * Single-flight access token refresh using the 7-day HttpOnly refresh_token cookie.
 * Concurrent 401s or proactive refreshes share one in-flight POST /auth/refresh call.
 * @returns {Promise<string>}
 */
export const refreshAccessToken = () => {
  if (!activeRefreshPromise) {
    activeRefreshPromise = axios
      .post('/auth/refresh', null, {
        baseURL: AUTH_BASE_URL,
        withCredentials: true,
        timeout: 45000,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      })
      .then((res) => {
        const nextToken = res?.data?.access_token;
        if (!nextToken) {
          throw new Error('Refresh response did not contain an access token.');
        }
        useAuthStore
          .getState()
          .updateToken(nextToken, res?.data?.expires_in);
        return nextToken;
      })
      .finally(() => {
        activeRefreshPromise = null;
      });
  }
  return activeRefreshPromise;
};

axiosClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;

    if (token && !config.skipAuth) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    console.error('[Axios Request Error]:', error);
    return Promise.reject(error);
  },
);

axiosClient.interceptors.response.use(
  (response) => {
    if (response.data !== undefined) {
      return response.data;
    }
    return response;
  },
  async (error) => {
    const status = error.response?.status;
    const originalRequest = error.config;
    const url = originalRequest?.url || '';
    const isLoginRequest = url.includes('/auth/login');
    const isRefreshRequest = url.includes('/auth/refresh');
    const isLogoutRequest = url.includes('/auth/logout');

    if (status === 401) {
      if (isLoginRequest) {
        const detail = error.response?.data?.detail;
        const formattedDetail = Array.isArray(detail)
          ? detail
              .map((item) => item?.msg)
              .filter(Boolean)
              .join(', ')
          : typeof detail === 'string'
            ? detail
            : null;
        toast.error(formattedDetail || 'Invalid email or password.');
        return Promise.reject({
          status,
          message: formattedDetail || 'Invalid email or password.',
          data: error.response?.data,
        });
      }

      if (isLogoutRequest) {
        return Promise.reject({
          status,
          message: error.message || 'Logout unauthorized',
          data: error.response?.data,
        });
      }

      if (
        !isRefreshRequest &&
        originalRequest &&
        !originalRequest._retry &&
        useAuthStore.getState().isAuthenticated
      ) {
        originalRequest._retry = true;
        try {
          const nextToken = await refreshAccessToken();
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${nextToken}`;
          return axiosClient(originalRequest);
        } catch (refreshError) {
          forceSessionLogout();
          return Promise.reject({
            status: refreshError?.response?.status || 401,
            message: 'Session expired. Please log in again.',
            data: refreshError?.response?.data,
          });
        }
      }

      forceSessionLogout();
      return Promise.reject({
        status,
        message: 'Session expired. Please log in again.',
        data: error.response?.data,
      });
    }

    const detail = error.response?.data?.detail;
    const formattedDetail = Array.isArray(detail)
      ? detail
          .map((item) => item?.msg)
          .filter(Boolean)
          .join(', ')
      : typeof detail === 'string'
        ? detail
        : null;
    const message =
      formattedDetail ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';
    const skipErrorToast = Boolean(originalRequest?.skipErrorToast);

    console.error(`[Axios Response Error ${status || ''}]:`, message);

    if (!skipErrorToast) {
      switch (status) {
        case 403:
          toast.error('Access denied: You do not have permission.');
          break;
        case 404:
          toast.error('Requested resource not found.');
          break;
        case 500:
          toast.error('Internal server error. Please try again later.');
          break;
        default:
          if (error.code === 'ECONNABORTED') {
            toast.error('Request timeout. Please check your network connection.');
          } else if (!error.response) {
            toast.error('Network error. Please check your internet connection.');
          } else {
            toast.error(message);
          }
          break;
      }
    }

    return Promise.reject({
      status,
      message,
      data: error.response?.data,
    });
  },
);

export default axiosClient;
