import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import {
  listAuthUsers,
  loginUser,
  logoutUser,
  resetPassword,
} from '../apis/authApi';
import { useAuthStore } from '../../store/useAuthStore';
import { UUID_REGEX, decodeJwtPayload } from '../../utils/rbacHelpers';

export const authKeys = {
  users: ['auth', 'users'],
};

export const useAuthUsersQuery = (options = {}) => {
  const skipToast = Boolean(options?.skipErrorToast ?? true);

  return useQuery({
    queryKey: authKeys.users,
    queryFn: async () => {
      try {
        return await listAuthUsers({ skipErrorToast: true });
      } catch (err) {
        if (!skipToast && err?.status !== 401) {
          toast.error('Unable to load users.', {
            toastId: 'auth-users-load-error',
          });
        }
        throw err;
      }
    },
    enabled: options?.enabled ?? true,
  });
};

export const useLoginMutation = () => {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: ({ email, password }) =>
      loginUser({
        email: email.trim(),
        password,
      }),
    onSuccess: (data, variables) => {
      const token = data?.access_token;
      if (!token) {
        toast.error('Login succeeded without an access token.');
        return;
      }

      const claims = decodeJwtPayload(token);
      const rawId = [claims?.sub, claims?.user_id].find(
        (value) => typeof value === 'string' && UUID_REGEX.test(value.trim()),
      );
      const resolvedId = rawId ? rawId.trim() : null;
      const resolvedEmail =
        (typeof claims?.email === 'string' && claims.email.trim()) ||
        variables.email.trim();
      const resolvedName =
        [claims?.name, claims?.preferred_username, resolvedEmail].find(
          (value) => typeof value === 'string' && value.trim().length > 0,
        ) || 'Administrator';

      setAuth(
        {
          id: resolvedId,
          name: resolvedName.trim(),
          email: resolvedEmail,
        },
        token,
        data?.expires_in,
      );

      toast.success('Signed in successfully.');
    },
  });
};

export const useLogoutMutation = () => {
  const logout = useAuthStore((state) => state.logout);

  return useMutation({
    mutationFn: () => logoutUser(),
    onSettled: () => {
      logout();
    },
  });
};

export const useResetPasswordMutation = () =>
  useMutation({
    mutationFn: ({ current_password, new_password }) =>
      resetPassword({
        current_password,
        new_password,
      }),
    onSuccess: () => {
      toast.success('Password updated successfully.');
    },
  });
