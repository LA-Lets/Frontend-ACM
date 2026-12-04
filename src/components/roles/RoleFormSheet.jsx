import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Copy, Edit3, Plus } from 'lucide-react';
import {
  useCloneRoleMutation,
  useCreateRoleMutation,
  useUpdateRoleMutation,
} from '../../app/query/useRolesQueries';
import { extractErrorMessage } from '../../utils/rbacHelpers';
import { ResponsiveModal } from '../ui/ResponsiveModal';

const buildCloneDefaultName = (sourceName) => {
  const base = typeof sourceName === 'string' ? sourceName.trim() : '';
  if (!base) {
    return 'Cloned Role';
  }
  const suffix = ' Copy';
  const maxBaseLength = 100 - suffix.length;
  const truncated =
    base.length > maxBaseLength ? base.slice(0, maxBaseLength).trimEnd() : base;
  return `${truncated}${suffix}`.slice(0, 100);
};

const getSheetMeta = (mode) => {
  if (mode === 'edit') {
    return {
      title: 'Edit Role',
      submitLabel: 'Save Changes',
      icon: Edit3,
    };
  }
  if (mode === 'clone') {
    return {
      title: 'Clone Role',
      submitLabel: 'Clone Role',
      icon: Copy,
    };
  }
  return {
    title: 'Create Role',
    submitLabel: 'Create Role',
    icon: Plus,
  };
};

const RoleFormBody = ({
  formId,
  mode,
  role,
  activeRoles,
  defaultValues,
  onClose,
  onPendingChange,
}) => {
  const nameInputId = useId();
  const descriptionInputId = useId();
  const [serverError, setServerError] = useState('');

  const createMutation = useCreateRoleMutation();
  const updateMutation = useUpdateRoleMutation();
  const cloneMutation = useCloneRoleMutation();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues,
    mode: 'onTouched',
  });

  const watchedName = useWatch({ control, name: 'name' }) ?? '';
  const watchedDescription = useWatch({ control, name: 'description' }) ?? '';

  const isPending =
    isSubmitting ||
    createMutation.isPending ||
    updateMutation.isPending ||
    cloneMutation.isPending;

  const onSubmit = async (values) => {
    setServerError('');
    onPendingChange?.(true);

    const trimmedName = values.name.trim();
    const rawDesc = (values.description || '').trim();
    const normalizedDescription = rawDesc === '' ? null : rawDesc;

    try {
      if (mode === 'edit' && role?.id) {
        await updateMutation.mutateAsync({
          roleId: role.id,
          payload: {
            name: trimmedName,
            description: normalizedDescription,
          },
        });
      } else if (mode === 'clone' && role?.id) {
        await cloneMutation.mutateAsync({
          roleId: role.id,
          payload: {
            name: trimmedName,
            description: normalizedDescription,
          },
        });
      } else {
        await createMutation.mutateAsync({
          name: trimmedName,
          description: normalizedDescription,
        });
      }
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

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={nameInputId}
            className="text-xs font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            Role Name <span style={{ color: 'var(--text-tertiary)' }}>*</span>
          </label>
          <span
            className="text-xs tabular-nums transition-colors duration-150"
            style={{
              color:
                watchedName.length >= 100
                  ? 'var(--status-danger)'
                  : watchedName.length >= 90
                    ? 'var(--status-warning)'
                    : 'var(--text-tertiary)',
            }}
          >
            {watchedName.length}/100
          </span>
        </div>
        <input
          id={nameInputId}
          type="text"
          maxLength={100}
          autoComplete="off"
          placeholder="e.g., Operations Manager"
          disabled={isPending}
          aria-invalid={Boolean(errors.name)}
          {...register('name', {
            required: 'Role name is required.',
            validate: (value) => {
              const trimmed = (value || '').trim();
              if (!trimmed) {
                return 'Role name is required.';
              }
              if (trimmed.length > 100) {
                return 'Role name must be 100 characters or fewer.';
              }
              const duplicate = activeRoles.some(
                (r) =>
                  r.name?.toLowerCase() === trimmed.toLowerCase() &&
                  (mode !== 'edit' || r.id !== role?.id),
              );
              if (duplicate) {
                return 'An active role with this name already exists.';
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
          placeholder="Describe responsibilities and intended scope..."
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

export const RoleFormSheet = ({
  open,
  mode = 'create',
  role = null,
  formNonce = 0,
  activeRoles = [],
  onClose,
}) => {
  const formId = useId();
  const [submitting, setSubmitting] = useState(false);
  const meta = getSheetMeta(mode);

  const defaultValues =
    mode === 'edit'
      ? {
          name: role?.name ?? '',
          description: role?.description ?? '',
        }
      : mode === 'clone'
        ? {
            name: buildCloneDefaultName(role?.name),
            description: role?.description ?? '',
          }
        : {
            name: '',
            description: '',
          };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={meta.title}
      icon={meta.icon}
      maxWidth="500px"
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
      <RoleFormBody
        key={`${mode}-${role?.id ?? 'new'}-${formNonce}`}
        formId={formId}
        mode={mode}
        role={role}
        activeRoles={activeRoles}
        defaultValues={defaultValues}
        onClose={onClose}
        onPendingChange={setSubmitting}
      />
    </ResponsiveModal>
  );
};

export default RoleFormSheet;
