import React from 'react';
import { BellIcon as BellSvg, CheckCircleIcon } from './Icons';
import { MESSAGES } from '../constants/messages';

function formatRelativeTime(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
}

export default function NotificationDropdown({
  open,
  notifications = [],
  unreadCount = 0,
  loading = false,
  markingId = '',
  onMarkRead,
  onMarkAllRead,
  onViewAll,
  onClose,
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label={MESSAGES.NOTIFICATION_CENTER_TITLE}
      data-testid="notification-dropdown"
      className="absolute right-0 mt-2 w-[340px] sm:w-[380px] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-lg z-50 overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--border-color)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {MESSAGES.NOTIFICATION_CENTER_TITLE}
          </h3>
          {unreadCount > 0 ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-600 text-white">
              {unreadCount}
            </span>
          ) : null}
        </div>
        {unreadCount > 0 ? (
          <button
            type="button"
            onClick={onMarkAllRead}
            data-testid="mark-all-read-btn"
            className="text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
          >
            {MESSAGES.NOTIFICATION_MARK_ALL_READ}
          </button>
        ) : null}
      </div>

      {/* List */}
      <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border-color)]">
        {loading ? (
          <div className="py-8 text-center text-xs text-[var(--text-muted)]">
            {MESSAGES.LOADING}
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-8 px-4 text-center">
            <BellSvg className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2 opacity-60" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {MESSAGES.NOTIFICATION_EMPTY_TITLE}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {MESSAGES.NOTIFICATION_EMPTY_TEXT}
            </p>
          </div>
        ) : (
          notifications.slice(0, 8).map((item) => {
            const isUnread = item.status !== 'Read';
            const studentName = item.studentId && item.studentId.student_name;
            return (
              <div
                key={item._id}
                data-testid={`notification-item-${item._id}`}
                className={`px-4 py-3 transition-colors ${
                  isUnread ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                } hover:bg-[var(--bg-hover)]`}
              >
                <div className="flex items-start gap-2.5">
                  {/* Unread Blue Dot */}
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                      isUnread ? 'bg-blue-600' : 'bg-transparent'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {item.title || item.type || 'Notification'}
                        {studentName ? ` - ${studentName}` : ''}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                        {formatRelativeTime(item.sentAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2 whitespace-pre-line">
                      {item.message}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-color)]">
                        {item.channel || 'InApp'}
                      </span>
                      {isUnread ? (
                        <button
                          type="button"
                          disabled={markingId === item._id}
                          onClick={() => onMarkRead(item._id)}
                          data-testid={`mark-read-btn-${item._id}`}
                          className="text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {MESSAGES.NOTIFICATION_MARK_READ}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-green-600 dark:text-green-400">
                          <CheckCircleIcon className="w-3.5 h-3.5" />
                          Read
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-[var(--border-color)] bg-[var(--bg-surface)] flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            if (onViewAll) onViewAll();
            if (onClose) onClose();
          }}
          data-testid="view-all-notifications-btn"
          className="text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
        >
          {MESSAGES.NOTIFICATION_VIEW_ALL}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          {MESSAGES.BTN_CLOSE}
        </button>
      </div>
    </div>
  );
}
