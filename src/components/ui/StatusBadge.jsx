import { ICON_STROKE } from '../../utils/rbacHelpers';

const BADGE_STYLES = {
  neutral: {
    bg: 'var(--bg-elevated)',
    color: 'var(--text-secondary)',
    border: 'var(--border-separator)',
    borderStyle: 'solid',
  },
  accent: {
    bg: 'var(--accent-soft)',
    color: 'var(--text-primary)',
    border: 'var(--border-strong)',
    borderStyle: 'solid',
  },
  success: {
    bg: 'var(--status-success-bg)',
    color: 'var(--status-success)',
    border: 'var(--status-success-border)',
    borderStyle: 'solid',
  },
  warning: {
    bg: 'var(--status-warning-bg)',
    color: 'var(--status-warning)',
    border: 'var(--status-warning-border)',
    borderStyle: 'solid',
  },
  danger: {
    bg: 'var(--status-danger-bg)',
    color: 'var(--status-danger)',
    border: 'var(--status-danger-border)',
    borderStyle: 'dashed',
  },
};

export const StatusBadge = ({
  variant = 'neutral',
  icon: Icon,
  dot = false,
  children,
  label,
  className = '',
}) => {
  const s = BADGE_STYLES[variant] || BADGE_STYLES.neutral;
  const content = children ?? label;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium leading-4 border whitespace-nowrap max-w-full ${className}`}
      style={{
        backgroundColor: s.bg,
        color: s.color,
        borderColor: s.border,
        borderStyle: s.borderStyle,
      }}
    >
      {dot ? (
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{
            backgroundColor:
              variant === 'danger' ? 'transparent' : 'currentColor',
            border: variant === 'danger' ? '1.5px solid currentColor' : 'none',
          }}
          aria-hidden="true"
        />
      ) : null}
      {!dot && Icon ? (
        <Icon
          className="w-4 h-4 shrink-0"
          strokeWidth={ICON_STROKE}
          aria-hidden="true"
        />
      ) : null}
      <span className="truncate">{content}</span>
    </span>
  );
};

export default StatusBadge;
