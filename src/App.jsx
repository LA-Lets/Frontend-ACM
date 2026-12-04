import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import {
  forceSessionLogout,
  refreshAccessToken,
} from './app/apis/axiosClient';
import { queryClient } from './app/query/queryClient';
import { router } from './app/router/router';
import { useAuthStore } from './store/useAuthStore';
import { useThemeStore } from './store/themeStorage';

const REFRESH_BUFFER_MS = 60 * 1000;

const App = () => {
  const theme = useThemeStore((state) => state.theme);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const token = useAuthStore((state) => state.token);
  const expiresAt = useAuthStore((state) => state.expiresAt);

  useEffect(() => {
    if (!isAuthenticated || !token) return undefined;

    const targetTime =
      (typeof expiresAt === 'number' && expiresAt > 0
        ? expiresAt
        : Date.now() + 15 * 60 * 1000) - REFRESH_BUFFER_MS;

    const triggerRefresh = () => {
      refreshAccessToken().catch(() => {
        forceSessionLogout();
      });
    };

    const delay = Math.max(0, targetTime - Date.now());
    const timer = window.setTimeout(triggerRefresh, delay);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && Date.now() >= targetTime) {
        triggerRefresh();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [isAuthenticated, token, expiresAt]);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ToastContainer
        theme={theme}
        position="top-right"
        autoClose={3200}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
      />
    </QueryClientProvider>
  );
};

export default App;
