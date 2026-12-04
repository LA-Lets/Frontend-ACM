import { createRoute, redirect } from '@tanstack/react-router';
import AdminLayout from '../../layouts/AdminLayout';
import UserPanelLayout from '../../layouts/UserPanelLayout';
import AccessManagementPage from '../../pages/access/AccessManagementPage';
import PermissionsCatalogPage from '../../pages/permissions/PermissionsCatalogPage';
import RolesPage from '../../pages/roles/RolesPage';
import UserPanelPage from '../../pages/user/UserPanelPage';
import { useAuthStore } from '../../store/useAuthStore';

export const createAccessControlRoutes = (rootRoute) => {
  const adminLayoutRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: 'admin-layout',
    component: AdminLayout,
    beforeLoad: () => {
      const state = useAuthStore.getState();
      if (!state.isAuthenticated) {
        throw redirect({ to: '/' });
      }
      if (state.sessionMode === 'user_preview') {
        throw redirect({ to: '/user' });
      }
    },
  });

  const rolesRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: '/roles',
    component: RolesPage,
  });

  const accessRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: '/access',
    component: AccessManagementPage,
    validateSearch: (search) => ({
      mode: search?.mode === 'users' ? 'users' : 'roles',
      roleId: typeof search?.roleId === 'string' ? search.roleId : '',
      userId: typeof search?.userId === 'string' ? search.userId : '',
    }),
  });

  const permissionsRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: '/permissions',
    component: PermissionsCatalogPage,
  });

  const userLayoutRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: 'user-panel-layout',
    component: UserPanelLayout,
    beforeLoad: () => {
      if (!useAuthStore.getState().isAuthenticated) {
        throw redirect({ to: '/' });
      }
    },
  });

  const userPanelRoute = createRoute({
    getParentRoute: () => userLayoutRoute,
    path: '/user',
    component: UserPanelPage,
  });

  return [
    adminLayoutRoute.addChildren([rolesRoute, accessRoute, permissionsRoute]),
    userLayoutRoute.addChildren([userPanelRoute]),
  ];
};

export default createAccessControlRoutes;
