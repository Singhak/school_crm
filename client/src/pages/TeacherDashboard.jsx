import React, { useCallback, useEffect, useState } from 'react';
import StatsCard from '../components/StatsCard';
import {
  BellIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  HomeIcon,
  LayersIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import { getAssigns, getTeacherLeaves, getTimetable } from '../services/teacherService';
import { getStudents } from '../services/studentService';
import { getHomework } from '../services/dashboardService';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function TeacherDashboard({ sessionData = null, onNavigate }) {
  const user = (sessionData && sessionData.user) || {};
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState([]);
  const [todayTimetable, setTodayTimetable] = useState([]);
  const [myStudentsCount, setMyStudentsCount] = useState(0);
  const [pendingHomeworkCount, setPendingHomeworkCount] = useState(0);
  const [leaveSummary, setLeaveSummary] = useState({ total: 0, pending: 0, approved: 0 });
  const [moreOpen, setMoreOpen] = useState(false);

  const todayDay = WEEKDAYS[new Date().getDay()];

  const loadTeacherDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [assignRes, timetableRes, studentRes, hwRes, leaveRes] = await Promise.all([
        getAssigns().catch(() => ({ data: [] })),
        getTimetable({ day: todayDay === 'Sunday' ? '' : todayDay }).catch(() => ({ data: [] })),
        getStudents({ status: 'active' }).catch(() => ({ data: [] })),
        getHomework({ status: 'Active' }).catch(() => ({ data: [] })),
        getTeacherLeaves().catch(() => ({ data: [] })),
      ]);

      const assignList = Array.isArray(assignRes && assignRes.data) ? assignRes.data : [];
      const ttList = Array.isArray(timetableRes && timetableRes.data) ? timetableRes.data : [];
      const studentList = Array.isArray(studentRes && studentRes.data) ? studentRes.data : [];
      const hwList = Array.isArray(hwRes && hwRes.data) ? hwRes.data : [];
      const leaves = Array.isArray(leaveRes && leaveRes.data) ? leaveRes.data : [];

      setAssignments(assignList);
      setTodayTimetable(
        ttList.filter((item) => todayDay !== 'Sunday' && item.day === todayDay)
      );
      setMyStudentsCount(studentList.length);

      const assignedClassSet = new Set(
        assignList.map((a) => String(a.className || '').trim().toLowerCase())
      );
      const myHw = hwList.filter((hw) =>
        assignedClassSet.has(String(hw.className || '').trim().toLowerCase())
      );
      setPendingHomeworkCount(myHw.length);

      setLeaveSummary({
        total: leaves.length,
        pending: leaves.filter((l) => l.status === 'Pending').length,
        approved: leaves.filter((l) => l.status === 'Approved').length,
      });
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

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome{user.name ? `, ${user.name}` : ''}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Your assigned classes, today&apos;s schedule, and pending classroom tasks.
          </p>
        </div>
        <button
          type="button"
          onClick={loadTeacherDashboard}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 self-start"
        >
          <RefreshIcon className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="My Classes"
          value={uniqueClasses.length}
          subtitle={uniqueClasses.length > 0 ? uniqueClasses.join(', ') : 'No assigned classes'}
          icon={LayersIcon}
          tone="blue"
          onClick={() => onNavigate && onNavigate('my-classes')}
        />
        <StatsCard
          title="My Students"
          value={myStudentsCount}
          subtitle="Across assigned classes"
          icon={UsersIcon}
          tone="emerald"
          onClick={() => onNavigate && onNavigate('my-classes')}
        />
        <StatsCard
          title="Pending Homework"
          value={pendingHomeworkCount}
          subtitle="Active assignments to review"
          icon={ClipboardListIcon}
          tone="amber"
          onClick={() => onNavigate && onNavigate('homework')}
        />
        <StatsCard
          title="My Leave Status"
          value={`${leaveSummary.approved} Approved`}
          subtitle={`${leaveSummary.pending} pending requests`}
          icon={CheckCircleIcon}
          tone="indigo"
          onClick={() => onNavigate && onNavigate('teacher-profile')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[18px] font-semibold text-slate-900">
                Today&apos;s Classes ({todayDay})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Periods scheduled for you today
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('timetable')}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              View Full Timetable
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500 py-6">Loading today&apos;s schedule...</p>
          ) : todayTimetable.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              No classes scheduled for {todayDay}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {todayTimetable.map((slot) => (
                <div
                  key={slot._id || `${slot.day}-${slot.period}-${slot.className}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Period {slot.period} — {slot.className}
                    </p>
                    <p className="text-xs text-slate-500">
                      {slot.subject}
                      {slot.startTime && slot.endTime
                        ? ` · ${slot.startTime} - ${slot.endTime}`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate('attendance')}
                    className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-medium hover:bg-blue-800"
                  >
                    Mark Attendance
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <h2 className="text-[18px] font-semibold text-slate-900">Quick Actions</h2>
          <div className="grid grid-cols-1 gap-2">
            {[
              { id: 'my-classes', label: 'My Classes & Students', Icon: LayersIcon },
              { id: 'attendance', label: 'Mark Class Attendance', Icon: CalendarIcon },
              { id: 'homework', label: 'Assign & Check Homework', Icon: ClipboardListIcon },
              { id: 'marks-entry', label: 'Enter Subject Marks', Icon: ClipboardListIcon },
              { id: 'notices', label: 'Send Class Notice', Icon: BellIcon },
              { id: 'teacher-profile', label: 'My Profile & Leave', Icon: UsersIcon },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate && onNavigate(id)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-slate-200 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Icon className="w-4 h-4 text-blue-700 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Teacher mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around"
      >
        {[
          { id: 'dashboard', label: 'Home', Icon: HomeIcon },
          { id: 'my-classes', label: 'My Classes', Icon: LayersIcon },
          { id: 'attendance', label: 'Attendance', Icon: CalendarIcon },
          { id: 'homework', label: 'Homework', Icon: ClipboardListIcon },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate && onNavigate(id)}
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium text-slate-700"
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen((prev) => !prev)}
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium text-slate-700"
        >
          <BellIcon className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {moreOpen ? (
        <div className="md:hidden fixed bottom-16 right-3 z-40 bg-white rounded-xl border border-slate-200 shadow-lg p-2 w-48 space-y-1">
          {[
            { id: 'timetable', label: 'My Timetable' },
            { id: 'marks-entry', label: 'Marks Entry' },
            { id: 'notices', label: 'Notices' },
            { id: 'teacher-profile', label: 'My Profile & Leave' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMoreOpen(false);
                if (onNavigate) onNavigate(item.id);
              }}
              className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100"
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
