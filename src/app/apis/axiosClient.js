import axios from 'axios';
import { toast } from 'react-toastify';
import { useAuthStore } from '../../store/useAuthStore';

const DEFAULT_API_BASE_URL = import.meta.env.DEV
  ? ''
  : 'https://access-control-ty60.onrender.com';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL,
  timeout: 45000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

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
  (error) => {
    const status = error.response?.status;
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
    const isLoginRequest = Boolean(error.config?.url?.includes('/auth/login'));
    const skipErrorToast = Boolean(error.config?.skipErrorToast);

    console.error(`[Axios Response Error ${status || ''}]:`, message);

    if (status === 401) {
      if (isLoginRequest) {
        toast.error(formattedDetail || 'Invalid email or password.');
      } else {
        toast.error('Session expired. Please log in again.');
        useAuthStore.getState().logout();
        if (typeof window !== 'undefined' && window.location.pathname !== '/') {
          window.location.href = '/';
        }
      }
    } else if (!skipErrorToast) {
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
