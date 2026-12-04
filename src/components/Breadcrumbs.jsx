import { Link, useLocation } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { ICON_STROKE } from '../utils/rbacHelpers';

const ROUTE_LABELS = {
  '/roles': 'Roles & Creation',
  '/access': 'Users & Access',
  '/permissions': 'Permissions Catalog',
};

const formatFallbackSegment = (segment) =>
  segment
    .split(/[-_]/g)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const Breadcrumbs = () => {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);

  const items = segments.map((segment, index) => {
    const path = `/${segments.slice(0, index + 1).join('/')}`;
    return {
      path,
      label: ROUTE_LABELS[path] || formatFallbackSegment(segment),
      isLast: index === segments.length - 1,
    };
  });

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0 text-sm">
      <Link
        to="/roles"
        className="hidden sm:inline font-medium hover:underline shrink-0"
        style={{ color: 'var(--text-tertiary)' }}
      >
        Access Control
      </Link>

      {items.map((item) => (
        <span key={item.path} className="flex items-center gap-2 min-w-0">
          <ChevronRight
            className="hidden sm:inline w-4 h-4 shrink-0"
            strokeWidth={ICON_STROKE}
            style={{ color: 'var(--text-tertiary)' }}
            aria-hidden="true"
          />
          {item.isLast ? (
            <span
              aria-current="page"
              className="font-semibold truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {item.label}
            </span>
          ) : (
            <Link
              to={item.path}
              className="font-medium hover:underline truncate"
              style={{ color: 'var(--text-tertiary)' }}
            >
              {item.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
};

export default Breadcrumbs;
