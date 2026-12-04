export const ToggleSwitch = ({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  title,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    title={title}
    disabled={disabled}
    onClick={(e) => {
      e.stopPropagation();
      if (!disabled) {
        onChange?.(!checked);
      }
    }}
    className="relative inline-flex items-center justify-center min-w-[44px] min-h-[44px] -my-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
  >
    <span
      className="relative inline-flex items-center w-[44px] h-[24px] rounded-full transition-colors duration-150 border"
      style={{
        backgroundColor: checked
          ? 'var(--toggle-on-bg)'
          : 'var(--toggle-off-bg)',
        borderColor: checked ? 'transparent' : 'var(--border-separator)',
      }}
    >
      <span
        data-checked={checked ? 'true' : 'false'}
        className="toggle-thumb inline-block h-[18px] rounded-full shadow-sm"
        style={{
          backgroundColor: checked
            ? 'var(--toggle-thumb-on)'
            : 'var(--toggle-thumb-off)',
        }}
      />
    </span>
  </button>
);

export default ToggleSwitch;
