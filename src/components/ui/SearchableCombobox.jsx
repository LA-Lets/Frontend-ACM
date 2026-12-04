import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { ICON_STROKE } from '../../utils/rbacHelpers';

export const SearchableCombobox = ({
  id,
  options = [],
  value = '',
  onChange,
  placeholder = 'Select an option...',
  searchPlaceholder = 'Filter options...',
  emptyText = 'No matches found',
  disabled = false,
  className = '',
  triggerClassName = '',
  hasError = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const listboxId = useId();
  const fallbackId = useId();
  const resolvedId = id || fallbackId;

  const selectedOption =
    options.find((opt) => opt.value === value) || null;

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredOptions = !normalizedQuery
    ? options
    : options.filter((opt) =>
        String(opt.label || '').toLowerCase().includes(normalizedQuery),
      );

  const safeActiveIndex =
    filteredOptions.length === 0
      ? -1
      : Math.min(Math.max(0, activeIndex), filteredOptions.length - 1);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  const openMenu = () => {
    if (disabled) return;
    const selectedIdx = options.findIndex((opt) => opt.value === value);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
    setIsOpen(true);
    window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  };

  const closeMenu = () => {
    setIsOpen(false);
    setSearchTerm('');
    setActiveIndex(0);
  };

  const selectOption = (opt) => {
    onChange?.(opt.value);
    closeMenu();
  };

  const handleKeyDown = (event) => {
    if (disabled) return;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else if (filteredOptions.length > 0) {
          setActiveIndex((prev) =>
            prev < filteredOptions.length - 1 ? prev + 1 : 0,
          );
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (isOpen && filteredOptions.length > 0) {
          setActiveIndex((prev) =>
            prev > 0 ? prev - 1 : filteredOptions.length - 1,
          );
        }
        break;
      case 'Enter':
        if (isOpen) {
          event.preventDefault();
          if (safeActiveIndex >= 0 && filteredOptions[safeActiveIndex]) {
            selectOption(filteredOptions[safeActiveIndex]);
          }
        }
        break;
      case 'Escape':
        if (isOpen) {
          event.preventDefault();
          event.stopPropagation();
          closeMenu();
        }
        break;
      case 'Tab':
        closeMenu();
        break;
      default:
        break;
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative min-w-0 ${className}`}
      onKeyDown={handleKeyDown}
    >
      <button
        id={resolvedId}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        aria-invalid={hasError || undefined}
        disabled={disabled}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        className={`input-control w-full min-h-[44px] sm:h-10 pl-3.5 pr-9 rounded-xl text-[16px] sm:text-sm text-left flex items-center justify-between gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${triggerClassName}`}
        style={
          hasError
            ? { borderColor: 'var(--status-danger-border)' }
            : undefined
        }
      >
        <span
          className="truncate"
          style={{
            color: selectedOption
              ? 'var(--text-primary)'
              : 'var(--text-tertiary)',
          }}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          strokeWidth={ICON_STROKE}
          style={{ color: 'var(--text-secondary)' }}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <div
          className="popover-menu absolute left-0 right-0 z-40 mt-2 rounded-2xl border overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            boxShadow: 'var(--shadow-float)',
          }}
        >
          <div
            className="p-2 border-b"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-separator)',
            }}
          >
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 shrink-0 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={ICON_STROKE}
                style={{ color: 'var(--text-tertiary)' }}
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchTerm}
                aria-label={searchPlaceholder}
                aria-activedescendant={
                  safeActiveIndex >= 0
                    ? `${listboxId}-option-${safeActiveIndex}`
                    : undefined
                }
                placeholder={searchPlaceholder}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setActiveIndex(0);
                }}
                className="input-control w-full h-9 pl-8 pr-2.5 rounded-lg text-[16px] sm:text-xs"
              />
            </div>
          </div>

          <ul
            id={listboxId}
            role="listbox"
            className="max-h-[240px] overflow-y-auto divide-y p-1"
            style={{ borderColor: 'var(--border-separator)' }}
          >
            {filteredOptions.length === 0 ? (
              <li
                className="px-3 py-4 text-xs text-center select-none"
                style={{ color: 'var(--text-secondary)' }}
              >
                {emptyText}
              </li>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isActive = safeActiveIndex === idx;
                return (
                  <li
                    key={opt.value}
                    id={`${listboxId}-option-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => selectOption(opt)}
                    className="px-3 py-2.5 sm:py-2 rounded-lg text-sm flex items-center justify-between gap-2 cursor-pointer transition-colors duration-100"
                    style={{
                      backgroundColor: isActive
                        ? 'var(--bg-hover)'
                        : 'transparent',
                      color: 'var(--text-primary)',
                      fontWeight: isSelected ? 600 : 400,
                    }}
                  >
                    <span className="truncate">{opt.label}</span>
                    <Check
                      className={`w-4 h-4 shrink-0 transition-opacity duration-100 ${
                        isSelected ? 'opacity-100' : 'opacity-0'
                      }`}
                      strokeWidth={ICON_STROKE}
                      aria-hidden="true"
                    />
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
};

export default SearchableCombobox;
