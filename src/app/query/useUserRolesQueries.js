import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import {
  assignUserRole,
  getRoleUsers,
  getUserRole,
  removeUserRole,
} from '../apis/userRolesApi';
import { shortUuid } from '../../utils/rbacHelpers';

export const userRoleKeys = {
  all: ['userRoles'],
  user: (userId) => ['userRoles', 'user', userId],
  roleUsers: (roleId) => ['userRoles', 'role', roleId],
};

export const useUserRoleQuery = (userId, options = {}) =>
  useQuery({
    queryKey: userRoleKeys.user(userId),
    queryFn: () =>
      getUserRole(userId, { skipErrorToast: Boolean(options?.skipErrorToast) }),
    enabled: Boolean(userId) && (options?.enabled ?? true),
  });

export const useAssignUserRoleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, payload }) => assignUserRole(userId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: userRoleKeys.all });
      const label = variables?.userId ? shortUuid(variables.userId) : 'user';
      toast.success(`Assigned role for ${label}.`);
    },
  });
};

export const useRemoveUserRoleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId) => removeUserRole(userId),
    onSuccess: (_data, userId) => {
      queryClient.invalidateQueries({ queryKey: userRoleKeys.all });
      const label = userId ? shortUuid(userId) : 'user';
      toast.success(`Removed role assignment for ${label}.`);
    },
  });
};

export const useRoleUsersQuery = (roleId, options = {}) =>
  useQuery({
    queryKey: userRoleKeys.roleUsers(roleId),
    queryFn: () =>
      getRoleUsers(roleId, { skipErrorToast: Boolean(options?.skipErrorToast) }),
    enabled: Boolean(roleId) && (options?.enabled ?? true),
  });
