import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  redirect,
} from '@tanstack/react-router';
import Login from '../../pages/Login';
import { useAuthStore } from '../../store/useAuthStore';
import { createAccessControlRoutes } from './AccessControlRoutes';

const rootRoute = createRootRoute({
  component: function RootLayout() {
    return <Outlet />;
  },
  notFoundComponent: function NotFoundFallback() {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const sessionMode = useAuthStore((state) => state.sessionMode);
    const targetRoute = !isAuthenticated
      ? '/'
      : sessionMode === 'user_preview'
        ? '/user'
        : '/roles';
    const targetLabel = !isAuthenticated
      ? 'Back to Sign In'
      : sessionMode === 'user_preview'
        ? 'Back to User Panel'
        : 'Back to Roles';

    return (
      <div
        className="min-h-[100dvh] flex items-center justify-center p-4"
        style={{
          backgroundColor: 'var(--bg-base)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="max-w-[460px] mx-auto py-16 text-center space-y-3">
          <p
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--text-tertiary)' }}
          >
            404 — Route Not Found
          </p>
          <h1 className="text-2xl font-semibold">Page Unavailable</h1>
          <p
            className="text-sm leading-normal"
            style={{ color: 'var(--text-secondary)' }}
          >
            The requested route does not exist in the Access Control console.
            Return to a verified workspace view.
          </p>
          <div className="pt-2">
            <Link
              to={targetRoute}
              className="pressable btn-primary inline-flex items-center justify-center min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold"
            >
              {targetLabel}
            </Link>
          </div>
        </div>
      </div>
    );
  },
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: Login,
  beforeLoad: () => {
    const state = useAuthStore.getState();
    if (state.isAuthenticated) {
      throw redirect({
        to: state.sessionMode === 'user_preview' ? '/user' : '/roles',
      });
    }
  },
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  ...createAccessControlRoutes(rootRoute),
]);

export const router = createRouter({ routeTree });

export default router;
