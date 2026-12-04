export const SegmentedControl = ({
  options = [],
  value,
  onChange,
  ariaLabel = 'Filter selector',
}) => {
  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value),
  );
  const count = Math.max(1, options.length);

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="relative grid p-1 rounded-xl border w-full sm:w-auto isolate"
      style={{
        gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-separator)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-lg border"
        style={{
          width: `calc((100% - 8px) / ${count})`,
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
          boxShadow: 'var(--shadow-card)',
          transform: `translateX(${activeIndex * 100}%)`,
          transition: 'transform 240ms var(--ease-in-out)',
        }}
      />

      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className="relative z-10 inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[40px] sm:min-h-[32px] px-3 sm:px-4 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap select-none transition-[color,transform] duration-150 active:scale-[0.97]"
            style={{
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' ? (
              <span
                className="tabular-nums text-xs px-1.5 py-0.5 rounded-full font-medium transition-colors duration-150"
                style={{
                  backgroundColor: isActive
                    ? 'var(--accent-soft)'
                    : 'transparent',
                  color: isActive
                    ? 'var(--text-primary)'
                    : 'var(--text-tertiary)',
                }}
              >
                {opt.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
};

export default SegmentedControl;
