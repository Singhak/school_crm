import React from 'react';
import { LayoutGridIcon, ListIcon } from './Icons';

/**
 * Segmented toggle for switching between 'grid' and 'list' views.
 */
export default function ViewModeToggle({ value = 'grid', onChange }) {
  const isGrid = value === 'grid';

  return (
    <div
      className="inline-flex items-center rounded-[10px] border border-slate-200 bg-slate-50 p-1 shrink-0"
      role="group"
      aria-label="View mode"
    >
      <button
        type="button"
        onClick={() => onChange && onChange('grid')}
        aria-pressed={isGrid}
        data-testid="view-mode-grid"
        className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
          isGrid
            ? 'bg-white text-blue-700 shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <LayoutGridIcon className="w-3.5 h-3.5" />
        <span>Grid</span>
      </button>
      <button
        type="button"
        onClick={() => onChange && onChange('list')}
        aria-pressed={!isGrid}
        data-testid="view-mode-list"
        className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
          !isGrid
            ? 'bg-white text-blue-700 shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        <ListIcon className="w-3.5 h-3.5" />
        <span>List</span>
      </button>
    </div>
  );
}
