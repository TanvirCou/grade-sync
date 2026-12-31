'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

const PAGE_SIZE = 10;

const Pagination = ({ page, count }: { page: number; count: number }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pages = Math.ceil(count / PAGE_SIZE);

  if (pages <= 1) return null;

  const goTo = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(next));
    router.push(`${pathname}?${params}`);
  };

  const from = Math.min((page - 1) * PAGE_SIZE + 1, count);
  const to = Math.min(page * PAGE_SIZE, count);

  // First, last and the pages around the current one.
  const shown = Array.from({ length: pages }, (_, index) => index + 1).filter(
    (item) => item === 1 || item === pages || Math.abs(item - page) <= 1
  );

  return (
    <nav
      aria-label="Pages"
      className="mt-4 flex items-center justify-between gap-3"
    >
      <p className="text-[13px] text-muted">
        {from} to {to} of {count}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="icon-btn disabled:opacity-40"
          disabled={page <= 1}
          onClick={() => goTo(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={18} />
        </button>
        {shown.map((item, index) => (
          <span key={item} className="flex items-center gap-1">
            {index > 0 && item - shown[index - 1] > 1 && (
              <span className="px-1 text-muted">…</span>
            )}
            <button
              type="button"
              onClick={() => goTo(item)}
              aria-label={`Page ${item}`}
              aria-current={item === page ? 'page' : undefined}
              className={`h-9 min-w-9 rounded-lg px-2 text-[13px] transition-colors ${
                item === page
                  ? 'bg-brand font-semibold text-white'
                  : 'text-muted hover:bg-white'
              }`}
            >
              {item}
            </button>
          </span>
        ))}
        <button
          type="button"
          className="icon-btn disabled:opacity-40"
          disabled={page >= pages}
          onClick={() => goTo(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </nav>
  );
};

export default Pagination;
