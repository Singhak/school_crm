import React from 'react';

const BADGE_STYLES = {
  primary: 'bg-blue-100 text-blue-800',
  amber: 'bg-amber-100 text-amber-800',
  green: 'bg-green-100 text-green-800',
  red: 'bg-red-100 text-red-800',
};

const VALUE_STYLES = {
  primary: 'text-blue-700',
  amber: 'text-slate-900',
  green: 'text-green-600',
  red: 'text-red-600',
};

export default function ReportCard({
  title,
  value,
  subtitle = '',
  badge = '',
  tone = 'primary',
}) {
  const badgeClass = BADGE_STYLES[tone] || BADGE_STYLES.primary;
  const valueClass = VALUE_STYLES[tone] || VALUE_STYLES.primary;

  return (
    <article
      className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col justify-between gap-2"
      data-testid="report-card"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-medium text-slate-700">{title}</h3>
        {badge ? (
          <span
            className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${badgeClass}`}
          >
            {badge}
          </span>
        ) : null}
      </div>

      <p className={`text-2xl font-bold ${valueClass}`}>{value}</p>

      {subtitle ? <p className="text-xs text-slate-500">{subtitle}</p> : null}
    </article>
  );
}
