export const PageHeader = ({ title, badge, description, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
    <div className="min-w-0">
      <div className="flex items-center gap-3 flex-wrap">
        <h1
          className="text-2xl sm:text-[28px] font-semibold leading-[1.25] tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          {title}
        </h1>
        {badge}
      </div>
      {description ? (
        <p
          className="text-sm leading-normal mt-2 max-w-[65ch]"
          style={{ color: 'var(--text-secondary)' }}
        >
          {description}
        </p>
      ) : null}
    </div>
    {action ? <div className="shrink-0">{action}</div> : null}
  </div>
);

export default PageHeader;
