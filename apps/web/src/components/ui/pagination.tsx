import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({ currentPage, totalPages, onPageChange, className }: PaginationProps) {
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav
      aria-label="Pagination"
      className={cn('flex items-center justify-between gap-s12', className)}
    >
      <span className="font-label text-label-sm text-slate-gray tabular-nums">
        Page {currentPage} of {totalPages}
      </span>

      <div className="flex items-center gap-s4">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="w-s32 h-s32 rounded-full border border-hairline flex items-center justify-center text-ink-black hover:bg-mist-gray disabled:opacity-40 disabled:pointer-events-none"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            aria-current={page === currentPage ? 'page' : undefined}
            className={cn(
              'w-s32 h-s32 rounded-full font-label text-label-sm tabular-nums transition-colors duration-state-change',
              page === currentPage
                ? 'bg-ink-black text-paper-white'
                : 'text-slate-gray hover:bg-mist-gray hover:text-ink-black',
            )}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="w-s32 h-s32 rounded-full border border-hairline flex items-center justify-center text-ink-black hover:bg-mist-gray disabled:opacity-40 disabled:pointer-events-none"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
