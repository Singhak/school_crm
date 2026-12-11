import React, { useCallback, useEffect, useState } from 'react';
import StatsCard from '../components/StatsCard';
import {
  BellIcon,
  CalendarIcon,
  ClipboardListIcon,
  LayersIcon,
  RefreshIcon,
} from '../components/Icons';
import { getAssigns, getTimetable } from '../services/teacherService';
import { getHomework, getNotices } from '../services/dashboardService';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TeacherDashboard({ sessionData = null, onNavigate }) {
  const user = (sessionData && sessionData.user) || {};
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState([]);
  const [todayTimetable, setTodayTimetable] = useState([]);
  const [pendingHomeworkCount, setPendingHomeworkCount] = useState(0);
  const [noticesCount, setNoticesCount] = useState(0);

  const todayDay = WEEKDAYS[new Date().getDay()];

  const loadTeacherDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [assignRes, timetableRes, hwRes, noticeRes] = await Promise.all([
        getAssigns().catch(() => ({ data: [] })),
        getTimetable({ day: todayDay === 'Sunday' ? '' : todayDay }).catch(() => ({ data: [] })),
        getHomework({ status: 'Active' }).catch(() => ({ data: [] })),
        getNotices().catch(() => ({ data: [] })),
      ]);

      const assignList = Array.isArray(assignRes && assignRes.data) ? assignRes.data : [];
      const ttList = Array.isArray(timetableRes && timetableRes.data) ? timetableRes.data : [];
      const hwList = Array.isArray(hwRes && hwRes.data) ? hwRes.data : [];
      const noticeList = Array.isArray(noticeRes && noticeRes.data) ? noticeRes.data : [];

      setAssignments(assignList);
      setTodayTimetable(
        ttList.filter((item) => todayDay !== 'Sunday' && item.day === todayDay)
      );

      const assignedClassSet = new Set(
        assignList.map((a) => String(a.className || '').trim().toLowerCase())
      );
      const myHw = hwList.filter((hw) =>
        assignedClassSet.has(String(hw.className || '').trim().toLowerCase())
      );
      setPendingHomeworkCount(myHw.length);
      setNoticesCount(noticeList.length);
    } finally {
      setLoading(false);
    }
  }, [todayDay]);

  useEffect(() => {
    loadTeacherDashboard();
  }, [loadTeacherDashboard]);

  const uniqueClasses = Array.from(
    new Set(assignments.map((a) => String(a.className || '').trim()).filter(Boolean))
  );
  const attendancePendingCount = uniqueClasses.length;

  return (
    <div className="space-y-5 pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            Welcome{user.name ? `, ${user.name}` : ''}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Your assigned classes, attendance, homework, and notices.
          </p>
        </div>
        <button
          type="button"
          onClick={loadTeacherDashboard}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 h-9 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-60 self-start"
        >
          <RefreshIcon className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Top 4 Cards - 2-col grid on mobile, 4-col on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatsCard
          label="My Classes"
          value={uniqueClasses.length}
          subtitle={uniqueClasses.length > 0 ? uniqueClasses.join(', ') : 'No assigned classes'}
          Icon={LayersIcon}
          accent="blue"
          loading={loading}
          onClick={() => onNavigate && onNavigate('my-classes')}
        />
        <StatsCard
          label="Today's Attendance Pending"
          value={attendancePendingCount}
          subtitle={attendancePendingCount > 0 ? 'Mark attendance today' : 'No classes assigned'}
          Icon={CalendarIcon}
          accent="amber"
          loading={loading}
          onClick={() => onNavigate && onNavigate('attendance')}
        />
        <StatsCard
          label="Homework Pending"
          value={pendingHomeworkCount}
          subtitle="Active assignments"
          Icon={ClipboardListIcon}
          accent="green"
          loading={loading}
          onClick={() => onNavigate && onNavigate('homework')}
        />
        <StatsCard
          label="Notices"
          value={noticesCount}
          subtitle="Recent announcements"
          Icon={BellIcon}
          accent="blue"
          loading={loading}
          onClick={() => onNavigate && onNavigate('notices')}
        />
      </div>

      {/* 1 List: Today's Classes / Assigned Classes */}
      <section className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
              Today&apos;s Classes ({todayDay})
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Periods scheduled for you today
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('timetable')}
            className="text-xs font-semibold text-[var(--primary)] dark:text-blue-400 hover:underline shrink-0"
          >
            Full Timetable
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-[var(--text-secondary)] py-6">Loading today&apos;s schedule...</p>
        ) : todayTimetable.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-sm text-[var(--text-secondary)]">
              {uniqueClasses.length > 0
                ? `Assigned classes: ${uniqueClasses.join(', ')}. No periods scheduled for ${todayDay}.`
                : `No classes scheduled for ${todayDay}.`}
            </p>
            {uniqueClasses.length > 0 ? (
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('my-classes')}
                className="inline-flex items-center px-3.5 h-9 rounded-[10px] bg-[var(--primary)] text-white text-xs font-semibold hover:bg-blue-800"
              >
                Open My Classes
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-2.5">
            {todayTimetable.slice(0, 5).map((slot) => (
              <div
                key={slot._id || `${slot.day}-${slot.period}-${slot.className}`}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    Period {slot.period} — {slot.className}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {slot.subject}
                    {slot.startTime && slot.endTime
                      ? ` · ${slot.startTime} - ${slot.endTime}`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('attendance')}
                  className="px-3 h-8 rounded-lg bg-[var(--primary)] text-white text-xs font-medium hover:bg-blue-800 shrink-0"
                >
                  Mark Attendance
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
