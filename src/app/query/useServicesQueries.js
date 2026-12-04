import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import {
  getService,
  getServicePermissions,
  getServices,
  registerService,
  setServiceActive,
  synchronizeService,
  updateService,
} from '../apis/servicesApi';

export const serviceKeys = {
  all: ['services'],
  detail: (serviceId) => ['services', serviceId],
  permissions: (serviceId, params) => [
    'services',
    serviceId,
    'permissions',
    params,
  ],
};

export const useServicesQuery = (options = {}) =>
  useQuery({
    queryKey: serviceKeys.all,
    queryFn: () =>
      getServices({ skipErrorToast: Boolean(options?.skipErrorToast) }),
    enabled: options?.enabled ?? true,
  });

export const useServiceQuery = (serviceId) =>
  useQuery({
    queryKey: serviceKeys.detail(serviceId),
    queryFn: () => getService(serviceId),
    enabled: Boolean(serviceId),
  });

export const useRegisterServiceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => registerService(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      toast.success('Service registered successfully.');
    },
  });
};

export const useUpdateServiceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ serviceId, payload }) => updateService(serviceId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      if (variables?.serviceId) {
        queryClient.invalidateQueries({
          queryKey: serviceKeys.detail(variables.serviceId),
        });
      }
      toast.success('Service updated successfully.');
    },
  });
};

export const useSetServiceActiveMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ serviceId, active }) => setServiceActive(serviceId, active),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      toast.success(
        variables?.active
          ? 'Service activated successfully.'
          : 'Service deactivated successfully.',
      );
    },
  });
};

export const useServicePermissionsQuery = (serviceId, params = {}) =>
  useQuery({
    queryKey: serviceKeys.permissions(serviceId, params),
    queryFn: () => getServicePermissions(serviceId, params),
    enabled: Boolean(serviceId),
  });

export const useSynchronizeServiceMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (serviceId) => synchronizeService(serviceId),
    onSuccess: (_data, serviceId) => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      queryClient.invalidateQueries({ queryKey: ['permissions'] });
      if (serviceId) {
        queryClient.invalidateQueries({
          queryKey: ['services', serviceId, 'permissions'],
        });
      }
      toast.success('Service permissions synchronized.');
    },
  });
};
