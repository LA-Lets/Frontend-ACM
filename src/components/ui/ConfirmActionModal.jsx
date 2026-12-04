import { useId } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { AlertTriangle, Check } from 'lucide-react';
import { ICON_STROKE } from '../../utils/rbacHelpers';
import { ResponsiveModal } from './ResponsiveModal';

export const ConfirmActionModal = ({
  open,
  onClose,
  onConfirm,
  isPending = false,
  title,
  description,
  consequences = [],
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  confirmDisabled = false,
  typeToConfirm = '',
  errorMessage = '',
}) => {
  const formId = useId();
  const inputId = useId();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { confirmationInput: '' },
    mode: 'onTouched',
  });

  const typedValue = useWatch({
    control,
    name: 'confirmationInput',
  });

  const requiresTyping = Boolean(typeToConfirm);
  const isExactMatch =
    requiresTyping && (typedValue || '').trim() === typeToConfirm;
  const typingMismatch = requiresTyping && !isExactMatch;
  const isDisabled =
    Boolean(confirmDisabled) ||
    Boolean(isPending) ||
    isSubmitting ||
    typingMismatch;

  const handleFormSubmit = async () => {
    if (isDisabled) return;
    await onConfirm?.();
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={title}
      icon={AlertTriangle}
      iconVariant={destructive ? 'danger' : 'neutral'}
      maxWidth="480px"
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <button
            type="button"
            onClick={() => onClose?.()}
            disabled={isPending || isSubmitting}
            className="pressable btn-secondary min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={isDisabled}
            className={`pressable min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              destructive ? 'btn-danger' : 'btn-primary'
            }`}
          >
            {isPending || isSubmitting ? 'Processing…' : confirmLabel}
          </button>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit(handleFormSubmit)}
        noValidate
        className="space-y-4"
      >
        <p
          className="text-sm leading-normal"
          style={{ color: 'var(--text-secondary)' }}
        >
          {description}
        </p>

        {Array.isArray(consequences) && consequences.length > 0 ? (
          <ul
            className="rounded-xl p-4 space-y-2 text-sm leading-normal list-disc pl-8"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            {consequences.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="animate-view rounded-xl border p-3 text-sm"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              borderColor: 'var(--status-danger-border)',
              color: 'var(--status-danger)',
            }}
          >
            {errorMessage}
          </div>
        ) : null}

        {requiresTyping ? (
          <div
            className="rounded-xl border p-4 space-y-2"
            style={{
              backgroundColor: 'var(--status-danger-bg)',
              borderColor: isExactMatch
                ? 'var(--status-success-border)'
                : 'var(--status-danger-border)',
            }}
          >
            <label
              htmlFor={inputId}
              className="block text-xs font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Type <strong className="font-semibold">{typeToConfirm}</strong> to
              confirm
            </label>
            <div className="relative">
              <input
                id={inputId}
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder={typeToConfirm}
                disabled={confirmDisabled || isPending}
                aria-invalid={Boolean(errors.confirmationInput)}
                {...register('confirmationInput', {
                  validate: (value) =>
                    (value || '').trim() === typeToConfirm ||
                    `Must match "${typeToConfirm}" exactly.`,
                })}
                className="input-control w-full min-h-[44px] sm:h-10 pl-3 pr-9 rounded-xl text-[16px] sm:text-sm disabled:opacity-50"
                style={{
                  borderColor: isExactMatch
                    ? 'var(--status-success-border)'
                    : errors.confirmationInput
                      ? 'var(--status-danger-border)'
                      : undefined,
                }}
              />
              {isExactMatch ? (
                <Check
                  className="animate-pop w-4 h-4 shrink-0 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={ICON_STROKE}
                  style={{ color: 'var(--status-success)' }}
                  aria-hidden="true"
                />
              ) : null}
            </div>
            {errors.confirmationInput ? (
              <p
                role="alert"
                className="text-xs font-medium"
                style={{ color: 'var(--status-danger)' }}
              >
                {errors.confirmationInput.message}
              </p>
            ) : null}
          </div>
        ) : null}
      </form>
    </ResponsiveModal>
  );
};

export default ConfirmActionModal;
