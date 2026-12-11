import React, { useEffect, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100];

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis-start');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis-end');
  pages.push(totalPages);
  return pages;
}

/**
 * Reusable pagination bar for list pages and tables.
 * Always renders when total > 0 so users can inspect totals, adjust page size,
 * navigate pages, or jump directly to a page on large datasets.
 */
export default function Pagination({
  page = 1,
  limit = 20,
  total = 0,
  totalPages = 0,
  onPageChange,
  onLimitChange,
  itemLabel = 'items',
}) {
  const safeTotal = Math.max(0, Number(total) || 0);
  const safeLimit = Math.max(1, Number(limit) || 20);
  const safePage = Math.max(1, Number(page) || 1);
  const safeTotalPages =
    totalPages > 0 ? totalPages : safeTotal === 0 ? 0 : Math.ceil(safeTotal / safeLimit);

  const [jumpInput, setJumpInput] = useState(String(safePage));

  useEffect(() => {
    setJumpInput(String(safePage));
  }, [safePage]);

  if (safeTotal === 0) return null;

  const startItem = (safePage - 1) * safeLimit + 1;
  const endItem = Math.min(safePage * safeLimit, safeTotal);
  const pageNumbers = buildPageNumbers(safePage, Math.max(1, safeTotalPages));

  function handleJumpSubmit(e) {
    e.preventDefault();
    if (!onPageChange) return;
    const parsed = Number.parseInt(jumpInput, 10);
    if (!Number.isFinite(parsed)) {
      setJumpInput(String(safePage));
      return;
    }
    const clamped = Math.min(Math.max(1, parsed), Math.max(1, safeTotalPages));
    setJumpInput(String(clamped));
    if (clamped !== safePage) {
      onPageChange(clamped);
    }
  }

  return (
    <nav
      aria-label="Pagination"
      className="bg-white rounded-2xl border border-slate-200 shadow-xs px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
    >
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
        <span>
          Showing{' '}
          <strong className="font-semibold text-slate-900">
            {startItem.toLocaleString('en-IN')}
          </strong>
          –
          <strong className="font-semibold text-slate-900">
            {endItem.toLocaleString('en-IN')}
          </strong>{' '}
          of{' '}
          <strong className="font-semibold text-slate-900">
            {safeTotal.toLocaleString('en-IN')}
          </strong>{' '}
          {itemLabel}
        </span>

        {onLimitChange ? (
          <label className="inline-flex items-center gap-1.5">
            <span className="text-slate-500">Per page:</span>
            <select
              value={safeLimit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              aria-label="Items per page"
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-700"
            >
              {PAGE_SIZE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 self-end lg:self-auto">
        <button
          type="button"
          onClick={() => onPageChange && onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className="h-9 px-2.5 rounded-[10px] border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {pageNumbers.map((entry) => {
          if (typeof entry !== 'number') {
            return (
              <span key={entry} className="px-1.5 text-xs text-slate-400 select-none">
                ...
              </span>
            );
          }
          const isActive = entry === safePage;
          return (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange && onPageChange(entry)}
              aria-current={isActive ? 'page' : undefined}
              className={`h-9 min-w-[36px] px-2.5 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-blue-700 text-white border border-blue-700 shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {entry.toLocaleString('en-IN')}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange && onPageChange(safePage + 1)}
          disabled={safePage >= safeTotalPages}
          aria-label="Next page"
          className="h-9 px-2.5 rounded-[10px] border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRightIcon className="w-4 h-4" />
        </button>

        {safeTotalPages > 1 ? (
          <form onSubmit={handleJumpSubmit} className="inline-flex items-center gap-1.5 ml-1">
            <label htmlFor="pagination-jump" className="text-xs text-slate-500">
              Go to
            </label>
            <input
              id="pagination-jump"
              type="number"
              min={1}
              max={safeTotalPages}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              aria-label="Go to page"
              className="w-16 h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs text-slate-800 focus:outline-none focus:border-blue-700"
            />
          </form>
        ) : null}
      </div>
    </nav>
  );
}
