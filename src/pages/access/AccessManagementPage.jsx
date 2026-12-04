import { useNavigate, useSearch } from '@tanstack/react-router';
import { useAuthUsersQuery } from '../../app/query/useAuthQueries';
import { usePermissionsQuery } from '../../app/query/usePermissionsQueries';
import { useRolesQuery } from '../../app/query/useRolesQueries';
import { useServicesQuery } from '../../app/query/useServicesQueries';
import { useUserRoleQuery } from '../../app/query/useUserRolesQueries';
import { RoleAccessEditor } from '../../components/access/RoleAccessEditor';
import { UserRoleManager } from '../../components/access/UserRoleManager';
import { PageHeader } from '../../components/ui/PageHeader';
import { RestrictedAccessState } from '../../components/ui/RestrictedAccessState';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { SkeletonTable } from '../../components/ui/SkeletonTable';
import { useAuthStore } from '../../store/useAuthStore';
import { ACM_PERMISSIONS, UUID_REGEX } from '../../utils/rbacHelpers';

export const AccessManagementPage = () => {
  const navigate = useNavigate();
  const search = useSearch({ strict: false });

  const mode = search?.mode === 'users' ? 'users' : 'roles';
  const urlRoleId = typeof search?.roleId === 'string' ? search.roleId : '';
  const urlUserId = typeof search?.userId === 'string' ? search.userId : '';

  const authUser = useAuthStore((state) => state.user);
  const candidateAuthId =
    typeof authUser?.id === 'string' ? authUser.id.trim() : '';
  const validAuthUserId = UUID_REGEX.test(candidateAuthId)
    ? candidateAuthId
    : '';

  const rolesQuery = useRolesQuery();
  const permissionsQuery = usePermissionsQuery(
    {},
    { skipErrorToast: mode === 'users' },
  );
  const servicesQuery = useServicesQuery({ skipErrorToast: true });
  const authUsersQuery = useAuthUsersQuery({ skipErrorToast: false });
  const selfUserRoleQuery = useUserRoleQuery(validAuthUserId, {
    skipErrorToast: true,
    enabled: Boolean(validAuthUserId),
  });

  const activeRoles = Array.isArray(rolesQuery.data)
    ? rolesQuery.data.filter(
      (r) => r.is_active !== false && r.deleted_at === null,
    )
    : [];
  const permissions = Array.isArray(permissionsQuery.data)
    ? permissionsQuery.data
    : [];
  const services = Array.isArray(servicesQuery.data) ? servicesQuery.data : [];
  const authUsers = Array.isArray(authUsersQuery.data)
    ? authUsersQuery.data
    : [];

  const servicesForbidden = servicesQuery.error?.status === 403;
  const selfRoleId = selfUserRoleQuery.data?.role_id || null;

  const activeRoleId =
    urlRoleId && activeRoles.some((role) => role.id === urlRoleId)
      ? urlRoleId
      : activeRoles[0]?.id || '';

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) return;
    navigate({
      to: '/access',
      search: (prev) => ({
        ...prev,
        mode: nextMode,
      }),
    });
  };

  const handleSelectRole = (nextRoleId) => {
    navigate({
      to: '/access',
      search: (prev) => ({
        ...prev,
        mode: 'roles',
        roleId: nextRoleId,
      }),
    });
  };

  const handleUserIdChange = (nextUserId) => {
    navigate({
      to: '/access',
      search: (prev) => ({
        ...prev,
        mode: 'users',
        userId: nextUserId,
      }),
    });
  };

  const handleJumpToRole = (targetRoleId) => {
    navigate({
      to: '/access',
      search: (prev) => ({
        ...prev,
        mode: 'roles',
        roleId: targetRoleId,
      }),
    });
  };

  const isPrimaryLoading =
    rolesQuery.isLoading ||
    (mode === 'roles' && permissionsQuery.isLoading);

  const primaryRolesError = rolesQuery.error;
  const primaryPermissionsError =
    mode === 'roles' ? permissionsQuery.error : null;

  const blockingError = primaryRolesError || primaryPermissionsError;
  const requiredPermHint = primaryRolesError
    ? ACM_PERMISSIONS.ROLE_LIST
    : ACM_PERMISSIONS.PERMISSION_LIST;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users, Roles & Access"
        action={
          <SegmentedControl
            ariaLabel="Access management mode"
            value={mode}
            onChange={handleModeChange}
            options={[
              {
                label: 'Manage by Role',
                value: 'roles',
                count:
                  rolesQuery.isLoading || rolesQuery.isError
                    ? undefined
                    : activeRoles.length,
              },
              {
                label: 'Manage by User',
                value: 'users',
                count:
                  authUsersQuery.isLoading || authUsersQuery.isError
                    ? undefined
                    : authUsers.length,
              },
            ]}
          />
        }
      />

      {isPrimaryLoading ? (
        <SkeletonTable rows={5} />
      ) : blockingError ? (
        <RestrictedAccessState
          status={blockingError.status || 500}
          requiredPermission={
            blockingError.status === 403 ? requiredPermHint : undefined
          }
          onRetry={() => {
            rolesQuery.refetch();
            permissionsQuery.refetch();
            servicesQuery.refetch();
            authUsersQuery.refetch();
          }}
        />
      ) : mode === 'roles' ? (
        <div key="roles-view" className="animate-view">
          <RoleAccessEditor
            roles={activeRoles}
            permissions={permissions}
            services={services}
            servicesForbidden={servicesForbidden}
            selectedRoleId={activeRoleId}
            onSelectRole={handleSelectRole}
            selfRoleId={selfRoleId}
          />
        </div>
      ) : (
        <div key="users-view" className="animate-view">
          <UserRoleManager
            roles={activeRoles}
            services={services}
            authUsers={authUsers}
            authUsersLoading={authUsersQuery.isLoading}
            authUsersError={authUsersQuery.error}
            onRetryAuthUsers={() => authUsersQuery.refetch()}
            initialUserId={urlUserId}
            onUserIdChange={handleUserIdChange}
            authUserId={validAuthUserId}
            onJumpToRole={handleJumpToRole}
          />
        </div>
      )}
    </div>
  );
};

export default AccessManagementPage;
