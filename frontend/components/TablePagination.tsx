'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface TablePaginationProps {
  currentPage: number;
  lastPage: number;
  loading?: boolean;
  onPageChange: (page: number) => void;
}

type PageItem = number | 'ellipsis-left' | 'ellipsis-right';

function getPageItems(current: number, total: number): PageItem[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  if (current <= 3) {
    return [1, 2, 3, 'ellipsis-right', total - 2, total - 1, total];
  }

  if (current >= total - 2) {
    return [1, 2, 3, 'ellipsis-left', total - 2, total - 1, total];
  }

  return [1, 'ellipsis-left', current - 1, current, current + 1, 'ellipsis-right', total];
}

export function TablePagination({
  currentPage,
  lastPage,
  loading = false,
  onPageChange,
}: TablePaginationProps) {
  const safeLastPage = Math.max(1, lastPage || 1);
  const safeCurrentPage = Math.min(Math.max(1, currentPage || 1), safeLastPage);
  const items = getPageItems(safeCurrentPage, safeLastPage);

  return (
    <div className="saas-pagination-bar" role="navigation" aria-label="Pagination">
      <div className="saas-pagination-info">
        Page <strong>{safeCurrentPage}</strong> of <strong>{safeLastPage}</strong>
      </div>

      <div className="saas-pagination-group">
        <button
          type="button"
          className="saas-page-btn saas-page-nav"
          disabled={safeCurrentPage <= 1 || loading}
          onClick={() => onPageChange(Math.max(1, safeCurrentPage - 1))}
        >
          <ChevronLeft size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>Previous</span>
        </button>

        {items.map((item) =>
          typeof item === 'string' ? (
            <span key={item} className="saas-page-ellipsis" aria-hidden="true">
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={`saas-page-btn saas-page-num ${item === safeCurrentPage ? 'is-active' : ''}`}
              disabled={loading}
              aria-current={item === safeCurrentPage ? 'page' : undefined}
              onClick={() => onPageChange(item)}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          className="saas-page-btn saas-page-nav"
          disabled={safeCurrentPage >= safeLastPage || loading}
          onClick={() => onPageChange(Math.min(safeLastPage, safeCurrentPage + 1))}
        >
          <span>Next</span>
          <ChevronRight size={14} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default TablePagination;
