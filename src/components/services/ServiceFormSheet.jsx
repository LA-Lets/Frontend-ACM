import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Edit3, Plus } from 'lucide-react';
import {
  useRegisterServiceMutation,
  useUpdateServiceMutation,
} from '../../app/query/useServicesQueries';
import {
  SERVICE_IDENTIFIER_REGEX,
  extractErrorMessage,
} from '../../utils/rbacHelpers';
import { CopyChip } from '../ui/CopyChip';
import { ResponsiveModal } from '../ui/ResponsiveModal';

const getSheetMeta = (mode) =>
  mode === 'edit'
    ? {
        title: 'Edit Service',
        submitLabel: 'Save Changes',
        icon: Edit3,
      }
    : {
        title: 'Register Service',
        submitLabel: 'Register Service',
        icon: Plus,
      };

const ServiceFormBody = ({
  formId,
  mode,
  service,
  defaultValues,
  onClose,
  onSaved,
  onPendingChange,
}) => {
  const identifierInputId = useId();
  const nameInputId = useId();
  const pathInputId = useId();
  const descriptionInputId = useId();
  const [serverError, setServerError] = useState('');

  const registerMutation = useRegisterServiceMutation();
  const updateMutation = useUpdateServiceMutation();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues,
    mode: 'onTouched',
  });

  const watchedIdentifier = useWatch({ control, name: 'identifier' }) ?? '';
  const watchedName = useWatch({ control, name: 'name' }) ?? '';
  const watchedDescription = useWatch({ control, name: 'description' }) ?? '';

  const isPending =
    isSubmitting || registerMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values) => {
    setServerError('');
    onPendingChange?.(true);

    const trimmedName = (values.name || '').trim();
    const trimmedPath = (values.permission_config_path || '').trim();
    const rawDesc = (values.description || '').trim();
    const normalizedDescription = rawDesc === '' ? null : rawDesc;

    try {
      let saved;
      if (mode === 'edit' && service?.id) {
        saved = await updateMutation.mutateAsync({
          serviceId: service.id,
          payload: {
            name: trimmedName,
            description: normalizedDescription,
            permission_config_path: trimmedPath,
          },
        });
      } else {
        saved = await registerMutation.mutateAsync({
          identifier: (values.identifier || '').trim(),
          name: trimmedName,
          description: normalizedDescription,
          permission_config_path: trimmedPath,
        });
      }
      onSaved?.(saved, mode);
      onClose?.();
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      onPendingChange?.(false);
    }
  };

  return (
    <form
      id={formId}
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-5"
    >
      {serverError ? (
        <div
          role="alert"
          className="animate-view rounded-xl border p-3 text-sm"
          style={{
            backgroundColor: 'var(--status-danger-bg)',
            borderColor: 'var(--status-danger-border)',
            color: 'var(--status-danger)',
          }}
        >
          {serverError}
        </div>
      ) : null}

      {mode === 'edit' && service ? (
        <div
          className="rounded-xl border p-3 flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-separator)',
          }}
        >
          <div className="min-w-0">
            <p
              className="text-xs font-medium"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Service Identifier (Immutable)
            </p>
            <p
              className="text-sm font-semibold font-mono-code truncate mt-0.5"
              style={{ color: 'var(--text-primary)' }}
            >
              {service.identifier}
            </p>
          </div>
          <CopyChip
            value={service.identifier}
            displayValue={service.identifier}
            toastMessage={`Copied ${service.identifier}`}
            label={`Copy identifier ${service.identifier}`}
          />
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={identifierInputId}
              className="text-xs font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Service Identifier{' '}
              <span style={{ color: 'var(--text-tertiary)' }}>*</span>
            </label>
            <span
              className="text-xs tabular-nums transition-colors duration-150"
              style={{
                color:
                  watchedIdentifier.length >= 100
                    ? 'var(--status-danger)'
                    : watchedIdentifier.length >= 90
                      ? 'var(--status-warning)'
                      : 'var(--text-tertiary)',
              }}
            >
              {watchedIdentifier.length}/100
            </span>
          </div>
          <input
            id={identifierInputId}
            type="text"
            maxLength={100}
            autoComplete="off"
            placeholder="e.g., tms or billing_service"
            disabled={isPending}
            aria-invalid={Boolean(errors.identifier)}
            {...register('identifier', {
              required: 'Service identifier is required.',
              validate: (value) => {
                const trimmed = (value || '').trim();
                if (!trimmed) {
                  return 'Service identifier is required.';
                }
                if (trimmed.length > 100) {
                  return 'Identifier must be 100 characters or fewer.';
                }
                if (!SERVICE_IDENTIFIER_REGEX.test(trimmed)) {
                  return 'Start with a lowercase letter or digit; use only a-z, 0-9, _ or -.';
                }
                return true;
              },
            })}
            className="input-control w-full min-h-[44px] sm:h-10 px-3 rounded-xl text-[16px] sm:text-sm font-mono-code"
            style={{
              borderColor: errors.identifier
                ? 'var(--status-danger-border)'
                : undefined,
            }}
          />
          {errors.identifier ? (
            <p
              role="alert"
              className="animate-view text-xs font-medium"
              style={{ color: 'var(--status-danger)' }}
            >
              {errors.identifier.message}
            </p>
          ) : (
            <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              Submitting an existing or deactivated identifier reactivates and updates it.
            </p>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={nameInputId}
            className="text-xs font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            Display Name <span style={{ color: 'var(--text-tertiary)' }}>*</span>
          </label>
          <span
            className="text-xs tabular-nums transition-colors duration-150"
            style={{
              color:
                watchedName.length >= 150
                  ? 'var(--status-danger)'
                  : watchedName.length >= 135
                    ? 'var(--status-warning)'
                    : 'var(--text-tertiary)',
            }}
          >
            {watchedName.length}/150
          </span>
        </div>
        <input
          id={nameInputId}
          type="text"
          maxLength={150}
          autoComplete="off"
          placeholder="e.g., Task Management System"
          disabled={isPending}
          aria-invalid={Boolean(errors.name)}
          {...register('name', {
            required: 'Service name is required.',
            validate: (value) => {
              const trimmed = (value || '').trim();
              if (!trimmed) {
                return 'Service name is required.';
              }
              if (trimmed.length > 150) {
                return 'Service name must be 150 characters or fewer.';
              }
              return true;
            },
          })}
          className="input-control w-full min-h-[44px] sm:h-10 px-3 rounded-xl text-[16px] sm:text-sm"
          style={{
            borderColor: errors.name ? 'var(--status-danger-border)' : undefined,
          }}
        />
        {errors.name ? (
          <p
            role="alert"
            className="animate-view text-xs font-medium"
            style={{ color: 'var(--status-danger)' }}
          >
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={pathInputId}
          className="block text-xs font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          Permission Config Path{' '}
          <span style={{ color: 'var(--text-tertiary)' }}>*</span>
        </label>
        <input
          id={pathInputId}
          type="text"
          autoComplete="off"
          placeholder="/opt/acm/permissions/tms.py"
          disabled={isPending}
          aria-invalid={Boolean(errors.permission_config_path)}
          {...register('permission_config_path', {
            required: 'Permission config path is required.',
            validate: (value) => {
              const trimmed = (value || '').trim();
              if (!trimmed) {
                return 'Permission config path is required.';
              }
              if (!/\.py$/i.test(trimmed)) {
                return 'Path must point to a Python (.py) file.';
              }
              return true;
            },
          })}
          className="input-control w-full min-h-[44px] sm:h-10 px-3 rounded-xl text-[16px] sm:text-sm font-mono-code"
          style={{
            borderColor: errors.permission_config_path
              ? 'var(--status-danger-border)'
              : undefined,
          }}
        />
        {errors.permission_config_path ? (
          <p
            role="alert"
            className="animate-view text-xs font-medium"
            style={{ color: 'var(--status-danger)' }}
          >
            {errors.permission_config_path.message}
          </p>
        ) : (
          <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
            Existing <code className="font-mono-code">.py</code> file under the server&apos;s{' '}
            <code className="font-mono-code">PERMISSION_CONFIG_ROOT</code>.
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={descriptionInputId}
            className="text-xs font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            Description{' '}
            <span style={{ color: 'var(--text-tertiary)' }}>(optional)</span>
          </label>
          <span
            className="text-xs tabular-nums transition-colors duration-150"
            style={{
              color:
                watchedDescription.length >= 500
                  ? 'var(--status-danger)'
                  : watchedDescription.length >= 450
                    ? 'var(--status-warning)'
                    : 'var(--text-tertiary)',
            }}
          >
            {watchedDescription.length}/500
          </span>
        </div>
        <textarea
          id={descriptionInputId}
          rows={3}
          maxLength={500}
          placeholder="Describe the service authorization scope..."
          disabled={isPending}
          aria-invalid={Boolean(errors.description)}
          {...register('description', {
            validate: (value) => {
              if ((value || '').length > 500) {
                return 'Description must be 500 characters or fewer.';
              }
              return true;
            },
          })}
          className="input-control w-full p-3 rounded-xl text-[16px] sm:text-sm resize-none"
          style={{
            borderColor: errors.description
              ? 'var(--status-danger-border)'
              : undefined,
          }}
        />
        {errors.description ? (
          <p
            role="alert"
            className="animate-view text-xs font-medium"
            style={{ color: 'var(--status-danger)' }}
          >
            {errors.description.message}
          </p>
        ) : mode === 'edit' ? (
          <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
            Leave blank to clear the existing description on save.
          </p>
        ) : null}
      </div>
    </form>
  );
};

export const ServiceFormSheet = ({
  open,
  mode = 'create',
  service = null,
  formNonce = 0,
  onClose,
  onSaved,
}) => {
  const formId = useId();
  const [submitting, setSubmitting] = useState(false);
  const meta = getSheetMeta(mode);

  const defaultValues =
    mode === 'edit'
      ? {
          identifier: service?.identifier ?? '',
          name: service?.name ?? '',
          permission_config_path: service?.permission_config_path ?? '',
          description: service?.description ?? '',
        }
      : {
          identifier: '',
          name: '',
          permission_config_path: '',
          description: '',
        };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={meta.title}
      icon={meta.icon}
      maxWidth="540px"
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => onClose?.()}
            className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={submitting}
            className="pressable btn-primary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Saving…' : meta.submitLabel}
          </button>
        </div>
      }
    >
      <ServiceFormBody
        key={`${mode}-${service?.id ?? 'new'}-${formNonce}`}
        formId={formId}
        mode={mode}
        service={service}
        defaultValues={defaultValues}
        onClose={onClose}
        onSaved={onSaved}
        onPendingChange={setSubmitting}
      />
    </ResponsiveModal>
  );
};

export default ServiceFormSheet;
