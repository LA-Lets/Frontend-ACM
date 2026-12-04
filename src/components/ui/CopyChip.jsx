import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  ICON_STROKE,
  copyToClipboard,
  shortUuid,
} from '../../utils/rbacHelpers';

export const CopyChip = ({
  value,
  displayValue,
  toastMessage,
  label = 'Copy value',
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async (e) => {
    e.stopPropagation();
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(true);
      toast.success(toastMessage || `Copied ${shortUuid(value)}`);
    } else {
      toast.error('Clipboard access failed. Please copy manually.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${value}`}
      aria-label={label}
      className="pressable btn-subtle inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-mono-code cursor-pointer max-w-full min-w-0"
    >
      <span className="truncate">{displayValue || value}</span>
      {copied ? (
        <Check
          className="w-4 h-4 shrink-0 animate-pop"
          strokeWidth={ICON_STROKE}
          aria-hidden="true"
        />
      ) : (
        <Copy
          className="w-4 h-4 shrink-0"
          strokeWidth={ICON_STROKE}
          style={{ color: 'var(--text-tertiary)' }}
          aria-hidden="true"
        />
      )}
    </button>
  );
};

export default CopyChip;
