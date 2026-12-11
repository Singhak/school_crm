import React from 'react';
import { TrendingDownIcon, TrendingUpIcon } from './Icons';

const ICON_ACCENTS = {
  blue: 'bg-[var(--primary-soft)] text-[var(--primary)] dark:text-blue-400',
  amber: 'bg-[var(--accent-amber-bg)] text-[var(--accent-amber-text)]',
  green: 'bg-[var(--accent-green-bg)] text-[var(--accent-green-text)]',
  red: 'bg-[var(--accent-red-bg)] text-[var(--accent-red-text)]',
};

const TREND_STYLES = {
  positive: 'bg-[var(--accent-green-bg)] text-[var(--accent-green-text)]',
  negative: 'bg-[var(--accent-red-bg)] text-[var(--accent-red-text)]',
  amber: 'bg-[var(--accent-amber-bg)] text-[var(--accent-amber-text)]',
  neutral: 'bg-[var(--bg-surface)] text-[var(--text-muted)]',
};

export default function StatsCard({
  label,
  value,
  subtitle = '',
  trend = '',
  trendTone = 'neutral',
  trendDirection = '',
  Icon,
  accent = 'blue',
  onClick,
  loading = false,
}) {
  const iconBgClass = ICON_ACCENTS[accent] || ICON_ACCENTS.blue;
  const trendClass = TREND_STYLES[trendTone] || TREND_STYLES.neutral;

  const cardClasses = [
    'bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-5 flex items-start justify-between gap-3 w-full text-left transition-all duration-200',
    onClick ? 'hover:shadow-md hover:border-[var(--primary)] cursor-pointer' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-[var(--text-muted)] truncate">{label}</p>
        <p className="text-[28px] font-bold text-[var(--text-primary)] leading-tight mt-1">
          {loading ? '...' : value}
        </p>
        {trend ? (
          <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap max-w-full truncate">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${trendClass}`}>
              {trendDirection === 'up' ? (
                <TrendingUpIcon className="w-3.5 h-3.5 shrink-0" />
              ) : trendDirection === 'down' ? (
                <TrendingDownIcon className="w-3.5 h-3.5 shrink-0" />
              ) : null}
              <span>{trend}</span>
            </span>
          </div>
        ) : null}
        {subtitle ? (
          <p className="text-xs text-[var(--text-muted)] mt-1.5 truncate">{subtitle}</p>
        ) : null}
      </div>
      {Icon ? (
        <div
          className={`w-10 h-10 rounded-full ${iconBgClass} flex items-center justify-center shrink-0`}
        >
          <Icon className="w-[18px] h-[18px]" />
        </div>
      ) : null}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cardClasses}>
        {content}
      </button>
    );
  }

  return <div className={cardClasses}>{content}</div>;
}
