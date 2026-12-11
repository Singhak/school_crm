import React from 'react';
import { BarChartIcon } from './Icons';

const BADGE_STYLES = {
  primary: 'bg-[var(--primary-soft)] text-[var(--primary)] dark:text-blue-300',
  amber: 'bg-[var(--accent-amber-bg)] text-[var(--accent-amber-text)]',
  green: 'bg-[var(--accent-green-bg)] text-[var(--accent-green-text)]',
  red: 'bg-[var(--accent-red-bg)] text-[var(--accent-red-text)]',
};

const VALUE_STYLES = {
  primary: 'text-[var(--text-primary)]',
  amber: 'text-[var(--text-primary)]',
  green: 'text-[var(--accent-green-text)]',
  red: 'text-[var(--accent-red-text)]',
};

export default function ReportCard({
  title,
  label,
  value,
  subtitle = '',
  badge = '',
  tone = 'primary',
  Icon = BarChartIcon,
}) {
  const badgeClass = BADGE_STYLES[tone] || BADGE_STYLES.primary;
  const valueClass = VALUE_STYLES[tone] || VALUE_STYLES.primary;
  const heading = title || label || '';

  return (
    <article
      className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm hover:shadow-md hover:border-[var(--primary)] transition-all duration-200 p-5 flex flex-col justify-between gap-3"
      data-testid="report-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] dark:text-blue-400 flex items-center justify-center shrink-0">
            <Icon className="w-[18px] h-[18px]" />
          </div>
          <h3 className="text-[13px] font-medium text-[var(--text-muted)] truncate">
            {heading}
          </h3>
        </div>

        {badge ? (
          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${badgeClass}`}
          >
            {badge}
          </span>
        ) : null}
      </div>

      <p className={`text-[28px] leading-tight font-bold ${valueClass}`}>{value}</p>

      {subtitle ? <p className="text-xs text-[var(--text-muted)]">{subtitle}</p> : null}
    </article>
  );
}
