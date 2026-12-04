export const SkeletonTable = ({ rows = 5 }) => (
  <div
    className="rounded-2xl border overflow-hidden"
    style={{
      backgroundColor: 'var(--bg-surface)',
      borderColor: 'var(--border-separator)',
    }}
    aria-busy="true"
    aria-label="Loading content"
  >
    <div
      className="h-10 px-4 flex items-center gap-4 border-b"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-separator)',
      }}
    >
      <div
        className="h-3 w-24 rounded-full skeleton-shimmer"
        style={{ backgroundColor: 'var(--border-separator)' }}
      />
      <div
        className="h-3 w-48 rounded-full skeleton-shimmer"
        style={{ backgroundColor: 'var(--border-separator)' }}
      />
      <div
        className="ml-auto h-3 w-16 rounded-full skeleton-shimmer"
        style={{ backgroundColor: 'var(--border-separator)' }}
      />
    </div>
    <div className="divide-y" style={{ borderColor: 'var(--border-separator)' }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="px-4 py-4 flex items-center justify-between gap-4"
        >
          <div className="space-y-2 flex-1 min-w-0">
            <div
              className="h-4 w-44 max-w-[60%] rounded skeleton-shimmer"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
            />
            <div
              className="h-3 w-72 max-w-[85%] rounded skeleton-shimmer"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
            />
          </div>
          <div
            className="h-6 w-16 rounded-full skeleton-shimmer shrink-0"
            style={{ backgroundColor: 'var(--bg-elevated)' }}
          />
          <div
            className="h-8 w-20 rounded-lg skeleton-shimmer shrink-0"
            style={{ backgroundColor: 'var(--bg-elevated)' }}
          />
        </div>
      ))}
    </div>
  </div>
);

export default SkeletonTable;
