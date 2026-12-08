import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ICON_STROKE } from '../../utils/rbacHelpers';
import { SelectControl } from './SelectControl';

const DEFAULT_PAGE_SIZES = [25, 50, 100];

export const PaginationBar = ({
  totalItems = 0,
  page = 1,
  pageSize = 25,
  onPageChange,
  onPageSizeChange,
  itemLabel = 'items',
  pageSizes = DEFAULT_PAGE_SIZES,
}) => {
  const minSize = pageSizes[0] || 25;
  if (totalItems <= minSize && pageSize === minSize) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(totalItems, currentPage * pageSize);

  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl border"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-separator)',
      }}
    >
      <div className="flex items-center gap-3 flex-wrap">
        <span
          className="text-xs tabular-nums"
          aria-label={`Showing ${startIndex} to ${endIndex} of ${totalItems} ${itemLabel}`}
          style={{ color: 'var(--text-secondary)' }}
        >
          <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {startIndex}–{endIndex}
          </strong>{' '}
          of{' '}
          <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {totalItems}
          </strong>
        </span>

        {typeof onPageSizeChange === 'function' ? (
          <div className="w-[84px]">
            <SelectControl
              aria-label="Rows per page"
              value={String(pageSize)}
              selectClassName="sm:h-8 min-h-[36px] text-xs py-0 pl-3 pr-9"
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </SelectControl>
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange?.(currentPage - 1)}
          aria-label="Previous page"
          className="pressable btn-secondary inline-flex items-center justify-center gap-1 min-h-[44px] sm:h-8 px-3 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft
            className="w-4 h-4 shrink-0"
            strokeWidth={ICON_STROKE}
            aria-hidden="true"
          />
          <span>Prev</span>
        </button>

        <span
          className="text-xs font-medium tabular-nums px-2"
          aria-label={`Page ${currentPage} of ${totalPages}`}
          style={{ color: 'var(--text-secondary)' }}
        >
          {currentPage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange?.(currentPage + 1)}
          aria-label="Next page"
          className="pressable btn-secondary inline-flex items-center justify-center gap-1 min-h-[44px] sm:h-8 px-3 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <span>Next</span>
          <ChevronRight
            className="w-4 h-4 shrink-0"
            strokeWidth={ICON_STROKE}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
};

export default PaginationBar;
