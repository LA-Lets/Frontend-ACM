import { createRoute, redirect } from '@tanstack/react-router';
import AdminLayout from '../../layouts/AdminLayout';
import AccessManagementPage from '../../pages/access/AccessManagementPage';
import TestUserCreationPage from '../../pages/admin/TestUserCreationPage';
import PermissionsCatalogPage from '../../pages/permissions/PermissionsCatalogPage';
import RolesPage from '../../pages/roles/RolesPage';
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

  const testUsersRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: '/test-users',
    component: TestUserCreationPage,
  });

  return [
    adminLayoutRoute.addChildren([
      rolesRoute,
      accessRoute,
      permissionsRoute,
      testUsersRoute,
    ]),
  ];
};

export default createAccessControlRoutes;
