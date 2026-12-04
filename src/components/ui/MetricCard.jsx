export const MetricCard = ({
  label,
  value,
  description,
  active = false,
  onClick,
}) => {
  const isClickable = typeof onClick === 'function';
  const Tag = isClickable ? 'button' : 'div';

  return (
    <Tag
      type={isClickable ? 'button' : undefined}
      onClick={isClickable ? onClick : undefined}
      aria-pressed={isClickable ? active : undefined}
      className={`rounded-2xl border p-4 text-left min-w-0 ${
        isClickable ? 'pressable card-clickable cursor-pointer' : ''
      }`}
      style={{
        backgroundColor: active ? 'var(--bg-elevated)' : 'var(--bg-surface)',
        borderColor: active
          ? 'var(--border-strong)'
          : 'var(--border-separator)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <p
        className="text-xs font-medium truncate"
        style={{ color: 'var(--text-secondary)' }}
      >
        {label}
      </p>
      <p
        className="tabular-nums text-2xl font-semibold leading-tight mt-2"
        style={{ color: 'var(--text-primary)' }}
      >
        {value}
      </p>
      {description ? (
        <p
          className="text-xs mt-1 truncate"
          title={description}
          style={{ color: 'var(--text-tertiary)' }}
        >
          {description}
        </p>
      ) : null}
    </Tag>
  );
};

export default MetricCard;
