import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ICON_STROKE } from '../../utils/rbacHelpers';

const ICON_BADGE_STYLES = {
  neutral: {
    bg: 'var(--bg-elevated)',
    border: 'var(--border-separator)',
    color: 'var(--text-primary)',
  },
  accent: {
    bg: 'var(--accent-soft)',
    border: 'var(--border-strong)',
    color: 'var(--text-primary)',
  },
  danger: {
    bg: 'var(--status-danger-bg)',
    border: 'var(--status-danger-border)',
    color: 'var(--status-danger)',
  },
};

export const ResponsiveModal = ({
  open,
  onClose,
  title,
  subtitle,
  icon: HeaderIcon,
  iconVariant = 'neutral',
  children,
  footer,
  maxWidth = '600px',
}) => {
  const titleId = useId();
  const [isScrolled, setIsScrolled] = useState(false);
  const panelRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    previousFocusRef.current = document.activeElement;
    const rafId = window.requestAnimationFrame(() => {
      if (
        panelRef.current &&
        !panelRef.current.contains(document.activeElement)
      ) {
        panelRef.current.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
        prev.focus({ preventScroll: true });
      }
    };
  }, [open, onClose]);

  const handleClose = () => {
    setIsScrolled(false);
    onClose?.();
  };

  const iconStyle = ICON_BADGE_STYLES[iconVariant] || ICON_BADGE_STYLES.neutral;

  return (
    <div
      data-open={open ? 'true' : 'false'}
      aria-hidden={!open}
      inert={!open}
      className="modal-root fixed inset-0 z-50 items-end sm:items-center justify-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="modal-backdrop fixed inset-0 bg-black/65 backdrop-blur-[8px]"
        onClick={handleClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="modal-panel relative z-10 w-full flex flex-col max-h-[92dvh] sm:max-h-[86dvh] rounded-t-3xl sm:rounded-2xl border overflow-hidden outline-none"
        style={{
          maxWidth,
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-separator)',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        <div
          className="sm:hidden flex justify-center pt-3 pb-1 shrink-0"
          aria-hidden="true"
        >
          <div
            className="w-9 h-1 rounded-full"
            style={{ backgroundColor: 'var(--border-strong)' }}
          />
        </div>

        <div
          className="flex items-start justify-between gap-4 px-4 sm:px-6 py-4 border-b shrink-0 transition-shadow duration-150"
          style={{
            borderColor: 'var(--border-separator)',
            boxShadow: isScrolled ? 'var(--shadow-card)' : 'none',
          }}
        >
          <div className="flex items-start gap-3 min-w-0">
            {HeaderIcon ? (
              <div
                className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor: iconStyle.bg,
                  borderColor: iconStyle.border,
                  color: iconStyle.color,
                }}
              >
                <HeaderIcon
                  className="w-4 h-4 shrink-0"
                  strokeWidth={ICON_STROKE}
                  aria-hidden="true"
                />
              </div>
            ) : null}

            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-lg font-semibold leading-[1.3] tracking-tight wrap-anywhere"
                style={{ color: 'var(--text-primary)' }}
              >
                {title}
              </h2>
              {subtitle ? (
                <p
                  className="text-sm leading-normal mt-1 max-w-[60ch]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {subtitle}
                </p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close dialog"
            className="pressable btn-subtle flex items-center justify-center min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] rounded-full cursor-pointer shrink-0 -mr-1 -mt-0.5"
          >
            <X
              className="w-5 h-5 sm:w-4 sm:h-4 shrink-0"
              strokeWidth={ICON_STROKE}
              aria-hidden="true"
            />
          </button>
        </div>

        <div
          onScroll={(e) => {
            const next = e.currentTarget.scrollTop > 4;
            if (next !== isScrolled) {
              setIsScrolled(next);
            }
          }}
          className="relative z-0 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 sm:py-6 flex-1"
        >
          {children}
        </div>

        {footer ? (
          <div
            className="relative z-10 px-4 sm:px-6 pt-4 border-t shrink-0"
            style={{
              borderColor: 'var(--border-separator)',
              backgroundColor: 'var(--bg-elevated)',
              paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))',
            }}
          >
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default ResponsiveModal;
