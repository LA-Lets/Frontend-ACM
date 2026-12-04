import { ICON_STROKE } from '../../utils/rbacHelpers';

export const EmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div
    className="rounded-2xl border px-6 py-12 flex flex-col items-center text-center"
    style={{
      backgroundColor: 'var(--bg-surface)',
      borderColor: 'var(--border-separator)',
    }}
  >
    {Icon ? (
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          color: 'var(--text-secondary)',
        }}
      >
        <Icon
          className="w-6 h-6 shrink-0"
          strokeWidth={ICON_STROKE}
          aria-hidden="true"
        />
      </div>
    ) : null}
    <h3
      className="text-base font-semibold leading-[1.4]"
      style={{ color: 'var(--text-primary)' }}
    >
      {title}
    </h3>
    <p
      className="text-sm leading-normal mt-2 max-w-[48ch]"
      style={{ color: 'var(--text-secondary)' }}
    >
      {description}
    </p>
    {actionLabel && typeof onAction === 'function' ? (
      <button
        type="button"
        onClick={onAction}
        className="pressable btn-secondary mt-6 min-h-[44px] sm:h-10 px-4 rounded-xl text-sm font-semibold cursor-pointer"
      >
        {actionLabel}
      </button>
    ) : null}
  </div>
);

export default EmptyState;
