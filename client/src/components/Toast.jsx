import React, { useEffect } from 'react';
import { AlertCircleIcon, RefreshIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

export default function Toast({
  open,
  title = MESSAGES.SERVER_UNREACHABLE,
  subtitle = MESSAGES.SERVER_RETRY_SUBTITLE,
  onRetry,
  onClose,
  retryLabel = MESSAGES.BTN_RETRY,
  duration = 5000,
  tone = 'error',
}) {
  useEffect(() => {
    if (!open || !duration) return undefined;
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [open, duration, onClose]);

  if (!open) return null;

  const iconColorClass =
    tone === 'success'
      ? 'text-green-600 dark:text-green-400'
      : tone === 'warning'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-50 bottom-20 left-4 right-4 md:bottom-auto md:left-auto md:top-5 md:right-5 md:w-full md:max-w-[360px]"
    >
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-2xl shadow-lg p-4 flex items-start gap-3 transition-all duration-200">
        <div className={`mt-0.5 shrink-0 ${iconColorClass}`}>
          <AlertCircleIcon className="w-5 h-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
            {title}
          </p>
          {subtitle ? (
            <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-snug">
              {subtitle}
            </p>
          ) : null}

          {onRetry ? (
            <div className="mt-2.5">
              <button
                type="button"
                onClick={onRetry}
                className="h-[36px] px-3.5 rounded-[10px] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RefreshIcon className="w-3.5 h-3.5" />
                <span>{retryLabel}</span>
              </button>
            </div>
          ) : null}
        </div>

        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-lg leading-none px-1 cursor-pointer shrink-0"
          >
            &times;
          </button>
        ) : null}
      </div>
    </div>
  );
}
