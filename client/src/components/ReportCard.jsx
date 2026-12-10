import React from 'react';
import { BarChartIcon } from './Icons';

const BADGE_STYLES = {
  primary: 'bg-blue-100 text-blue-800',
  amber: 'bg-amber-100 text-amber-800',
  green: 'bg-green-100 text-green-800',
  red: 'bg-red-100 text-red-800',
};

const VALUE_STYLES = {
  primary: 'text-slate-900',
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
  Icon = BarChartIcon,
}) {
  const badgeClass = BADGE_STYLES[tone] || BADGE_STYLES.primary;
  const valueClass = VALUE_STYLES[tone] || VALUE_STYLES.primary;

  return (
    <article
      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 flex flex-col justify-between gap-3"
      data-testid="report-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Icon className="w-[18px] h-[18px]" />
          </div>
          <h3 className="text-[13px] font-medium text-slate-500">{title}</h3>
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

      {subtitle ? <p className="text-xs text-slate-500">{subtitle}</p> : null}
    </article>
  );
}
