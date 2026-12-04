import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import {
  assignRolePermission,
  cloneRole,
  createRole,
  deleteRole,
  getRolePermissions,
  getRoles,
  removeRolePermission,
  updateRole,
} from '../apis/rolesApi';

export const roleKeys = {
  all: ['roles'],
  list: () => ['roles', 'list'],
  permissions: (roleId) => ['roles', roleId, 'permissions'],
};

export const useRolesQuery = (options = {}) =>
  useQuery({
    queryKey: roleKeys.all,
    queryFn: () =>
      getRoles({ skipErrorToast: Boolean(options?.skipErrorToast) }),
    enabled: options?.enabled ?? true,
  });

export const useRolePermissionsQuery = (roleId, options = {}) =>
  useQuery({
    queryKey: roleKeys.permissions(roleId),
    queryFn: () =>
      getRolePermissions(roleId, {
        skipErrorToast: Boolean(options?.skipErrorToast),
      }),
    enabled: Boolean(roleId) && (options?.enabled ?? true),
  });

export const useCreateRoleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => createRole(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: roleKeys.all });
      toast.success(
        created?.name
          ? `Created role "${created.name}".`
          : 'Role created successfully.',
      );
    },
  });
};

export const useUpdateRoleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ roleId, payload }) => updateRole(roleId, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: roleKeys.all });
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      toast.success(
        updated?.name
          ? `Updated role "${updated.name}".`
          : 'Role updated successfully.',
      );
    },
  });
};

export const useCloneRoleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ roleId, payload }) => cloneRole(roleId, payload),
    onSuccess: (cloned) => {
      queryClient.invalidateQueries({ queryKey: roleKeys.all });
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      toast.success(
        cloned?.name
          ? `Cloned role "${cloned.name}".`
          : 'Role cloned successfully.',
      );
    },
  });
};

export const useDeleteRoleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (roleId) => deleteRole(roleId),
    onSuccess: async (_data, deletedRoleId) => {
      if (deletedRoleId) {
        const deletedRoleUsersKey = ['userRoles', 'role', deletedRoleId];
        const deletedRolePermsKey = roleKeys.permissions(deletedRoleId);
        await queryClient.cancelQueries({ queryKey: deletedRoleUsersKey });
        await queryClient.cancelQueries({ queryKey: deletedRolePermsKey });
        queryClient.removeQueries({ queryKey: deletedRoleUsersKey });
        queryClient.removeQueries({ queryKey: deletedRolePermsKey });
        queryClient.setQueryData(roleKeys.all, (oldRoles) =>
          Array.isArray(oldRoles)
            ? oldRoles.filter((role) => role.id !== deletedRoleId)
            : oldRoles,
        );
      }
      queryClient.invalidateQueries({ queryKey: roleKeys.all });
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      queryClient.invalidateQueries({ queryKey: ['userRoles'] });
      toast.success('Role deleted successfully.');
    },
  });
};

export const useAssignRolePermissionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ roleId, permissionId }) =>
      assignRolePermission(roleId, permissionId),
    onSuccess: (_data, variables) => {
      if (variables?.roleId) {
        queryClient.invalidateQueries({
          queryKey: roleKeys.permissions(variables.roleId),
        });
      }
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      if (variables?.permissionId) {
        queryClient.invalidateQueries({
          queryKey: ['permissions', variables.permissionId, 'roles'],
        });
      }
      toast.success('Permission assigned to role.');
    },
  });
};

export const useRemoveRolePermissionMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ roleId, permissionId }) =>
      removeRolePermission(roleId, permissionId),
    onSuccess: (_data, variables) => {
      if (variables?.roleId) {
        queryClient.invalidateQueries({
          queryKey: roleKeys.permissions(variables.roleId),
        });
      }
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      if (variables?.permissionId) {
        queryClient.invalidateQueries({
          queryKey: ['permissions', variables.permissionId, 'roles'],
        });
      }
      toast.success('Permission removed from role.');
    },
  });
};

export const useSaveRolePermissionsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ roleId, toAdd = [], toRemove = [] }) => {
      const operations = [
        ...toAdd.map((permissionId) => ({
          type: 'add',
          permissionId,
          promise: assignRolePermission(roleId, permissionId),
        })),
        ...toRemove.map((permissionId) => ({
          type: 'remove',
          permissionId,
          promise: removeRolePermission(roleId, permissionId),
        })),
      ];

      const settled = await Promise.allSettled(
        operations.map((op) => op.promise),
      );

      const succeededAddIds = [];
      const succeededRemoveIds = [];
      const failedAddIds = [];
      const failedRemoveIds = [];
      const errors = [];

      settled.forEach((outcome, index) => {
        const op = operations[index];
        if (outcome.status === 'fulfilled') {
          if (op.type === 'add') {
            succeededAddIds.push(op.permissionId);
          } else {
            succeededRemoveIds.push(op.permissionId);
          }
        } else {
          if (op.type === 'add') {
            failedAddIds.push(op.permissionId);
          } else {
            failedRemoveIds.push(op.permissionId);
          }
          errors.push({
            type: op.type,
            permissionId: op.permissionId,
            error: outcome.reason,
          });
        }
      });

      return {
        succeededAddIds,
        succeededRemoveIds,
        failedAddIds,
        failedRemoveIds,
        errors,
      };
    },
    onSuccess: (result, variables) => {
      const succeededIds = [
        ...result.succeededAddIds,
        ...result.succeededRemoveIds,
      ];
      if (variables?.roleId) {
        queryClient.invalidateQueries({
          queryKey: roleKeys.permissions(variables.roleId),
        });
      }
      queryClient.invalidateQueries({ queryKey: roleKeys.all });
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      for (const permId of succeededIds) {
        queryClient.invalidateQueries({
          queryKey: ['permissions', permId, 'roles'],
        });
      }

      const failedCount =
        result.failedAddIds.length + result.failedRemoveIds.length;
      if (failedCount === 0 && succeededIds.length > 0) {
        toast.success(
          `Saved permissions (+${result.succeededAddIds.length} granted, -${result.succeededRemoveIds.length} revoked).`,
        );
      } else if (failedCount > 0 && succeededIds.length > 0) {
        toast.warning(
          `${succeededIds.length} saved, ${failedCount} failed (remaining staged).`,
        );
      }
    },
  });
};
