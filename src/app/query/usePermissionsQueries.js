import { useQuery } from '@tanstack/react-query';
import {
  getPermission,
  getPermissionRoles,
  getPermissions,
} from '../apis/permissionsApi';

export const permissionKeys = {
  all: ['permissions'],
  list: (params) => ['permissions', 'list', params],
  detail: (permissionId) => ['permissions', permissionId],
  roles: (permissionId) => ['permissions', permissionId, 'roles'],
};

export const usePermissionsQuery = (params = {}, options = {}) =>
  useQuery({
    queryKey: permissionKeys.list(params),
    queryFn: () =>
      getPermissions({
        ...params,
        skipErrorToast: Boolean(options?.skipErrorToast),
      }),
    enabled: options?.enabled ?? true,
  });

export const usePermissionQuery = (permissionId, options = {}) =>
  useQuery({
    queryKey: permissionKeys.detail(permissionId),
    queryFn: () => getPermission(permissionId),
    enabled: Boolean(permissionId) && (options?.enabled ?? true),
  });

export const usePermissionRolesQuery = (permissionId, options = {}) =>
  useQuery({
    queryKey: permissionKeys.roles(permissionId),
    queryFn: () =>
      getPermissionRoles(permissionId, {
        skipErrorToast: Boolean(options?.skipErrorToast),
      }),
    enabled: Boolean(permissionId) && (options?.enabled ?? true),
  });
