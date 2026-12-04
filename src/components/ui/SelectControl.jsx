import { ChevronDown } from 'lucide-react';
import { ICON_STROKE } from '../../utils/rbacHelpers';

export const SelectControl = ({
  className = '',
  selectClassName = '',
  style,
  children,
  ...props
}) => (
  <div className={`relative min-w-0 ${className}`}>
    <select
      {...props}
      className={`input-control select-control w-full min-h-[44px] sm:h-10 pl-3.5 pr-10 rounded-xl text-[16px] sm:text-sm cursor-pointer truncate disabled:opacity-50 disabled:cursor-not-allowed ${selectClassName}`}
      style={style}
    >
      {children}
    </select>
    <ChevronDown
      className="w-4 h-4 shrink-0 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
      strokeWidth={ICON_STROKE}
      style={{ color: 'var(--text-secondary)' }}
      aria-hidden="true"
    />
  </div>
);

export default SelectControl;
