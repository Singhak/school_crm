import React from 'react';

export default function StatsCard({
  label,
  value,
  subtitle = '',
  Icon,
  accent = 'blue',
  onClick,
  loading = false,
}) {
  const iconBgClass =
    accent === 'amber'
      ? 'bg-amber-50 text-amber-600'
      : 'bg-blue-50 text-blue-700';

  const cardClasses = [
    'bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-start justify-between gap-3 w-full text-left',
    onClick
      ? 'hover:shadow-md hover:border-blue-200 transition-all duration-200 cursor-pointer'
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-slate-500 truncate">{label}</p>
        <p className="text-[28px] font-bold text-slate-900 leading-tight mt-1">
          {loading ? '...' : value}
        </p>
        {subtitle ? (
          <p className="text-xs text-slate-500 mt-1 truncate">{subtitle}</p>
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
