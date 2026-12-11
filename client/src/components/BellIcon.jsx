import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BellIcon as BellSvg } from './Icons';
import NotificationDropdown from './NotificationDropdown';
import { getNotifications, markRead } from '../services/notificationService';
import { MESSAGES } from '../constants/messages';

function getStoredUserId() {
  if (typeof window === 'undefined') return '';
  try {
    const rawUser = window.localStorage.getItem('user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      return parsed._id || parsed.id || parsed.userId || '';
    }
  } catch {
    // Ignore parse errors
  }
  return '';
}

export default function BellIcon({ onViewAll }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingId, setMarkingId] = useState('');
  const containerRef = useRef(null);

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const userId = getStoredUserId();
      const res = await getNotifications({ userId, limit: 20 });
      const items = Array.isArray(res?.data) ? res.data : [];
      setNotifications(items);
      const nextUnread =
        typeof res?.unreadCount === 'number'
          ? res.unreadCount
          : items.filter((n) => n.status !== 'Read').length;
      setUnreadCount(nextUnread);
    } catch {
      // Keep topbar silent on background poll
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();

    function handleUpdate() {
      loadNotifications({ silent: true });
    }

    window.addEventListener('notifications:updated', handleUpdate);
    const interval = setInterval(() => {
      loadNotifications({ silent: true });
    }, 30000);

    return () => {
      window.removeEventListener('notifications:updated', handleUpdate);
      clearInterval(interval);
    };
  }, [loadNotifications]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  async function handleToggle() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      await loadNotifications({ silent: notifications.length > 0 });
    }
  }

  async function handleMarkRead(notificationId) {
    setMarkingId(notificationId);
    try {
      const res = await markRead({ notificationId });
      setNotifications((prev) =>
        prev.map((item) =>
          item._id === notificationId ? { ...item, status: 'Read' } : item
        )
      );
      if (typeof res?.data?.unreadCount === 'number') {
        setUnreadCount(res.data.unreadCount);
      } else {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // Ignore transient error
    } finally {
      setMarkingId('');
    }
  }

  async function handleMarkAllRead() {
    const userId = getStoredUserId();
    try {
      await markRead({ markAll: true, userId });
      setNotifications((prev) => prev.map((item) => ({ ...item, status: 'Read' })));
      setUnreadCount(0);
    } catch {
      // Ignore transient error
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        data-testid="topbar-bell-btn"
        aria-label={MESSAGES.NOTIFICATION_CENTER_TITLE}
        aria-expanded={open}
        className="relative h-10 w-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
      >
        <BellSvg className="w-[18px] h-[18px]" />
        {unreadCount > 0 ? (
          <span
            data-testid="bell-unread-badge"
            className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center leading-none shadow-sm"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>

      <NotificationDropdown
        open={open}
        notifications={notifications}
        unreadCount={unreadCount}
        loading={loading}
        markingId={markingId}
        onMarkRead={handleMarkRead}
        onMarkAllRead={handleMarkAllRead}
        onViewAll={onViewAll}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}
