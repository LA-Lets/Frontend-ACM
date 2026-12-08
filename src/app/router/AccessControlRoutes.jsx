import { createRoute, redirect } from '@tanstack/react-router';
import AdminLayout from '../../layouts/AdminLayout';
import AccessManagementPage from '../../pages/access/AccessManagementPage';
import PermissionsCatalogPage from '../../pages/permissions/PermissionsCatalogPage';
import RolesPage from '../../pages/roles/RolesPage';
import ServicesPage from '../../pages/services/ServicesPage';
import SettingsPage from '../../pages/settings/SettingsPage';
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

  const servicesRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: '/services',
    component: ServicesPage,
  });

  const settingsRoute = createRoute({
    getParentRoute: () => adminLayoutRoute,
    path: '/settings',
    component: SettingsPage,
  });

  return [
    adminLayoutRoute.addChildren([
      rolesRoute,
      accessRoute,
      permissionsRoute,
      servicesRoute,
      settingsRoute,
    ]),
  ];
};

export default createAccessControlRoutes;
