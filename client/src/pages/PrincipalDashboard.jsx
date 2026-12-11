import React, { useCallback, useEffect, useState } from 'react';
import StatsCard from '../components/StatsCard';
import Toast from '../components/Toast';
import {
  BellIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  LayersIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import { getPrincipalSummary } from '../services/authService';
import api from '../services/api';
import { MESSAGES } from '../constants/messages';

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function PrincipalDashboard({ sessionData = null, onNavigate }) {
  const user = (sessionData && sessionData.user) || {};
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState('');
  const [stats, setStats] = useState({
    presentToday: 0,
    absentToday: 0,
    teachersPresent: 0,
    pendingLeaves: 0,
    upcomingExams: 0,
    pendingHomework: 0,
  });
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [upcomingExams, setUpcomingExams] = useState([]);
  const [notices, setNotices] = useState([]);
  const [toast, setToast] = useState({ open: false, title: '', subtitle: '', tone: 'info' });

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPrincipalSummary();
      const data = (res && res.data) || {};
      if (data.stats) setStats(data.stats);
      setLeaveRequests(Array.isArray(data.leaveRequests) ? data.leaveRequests : []);
      setUpcomingExams(Array.isArray(data.upcomingExams) ? data.upcomingExams : []);
      setNotices(Array.isArray(data.notices) ? data.notices : []);
    } catch (err) {
      setToast({
        open: true,
        title: MESSAGES.SERVER_UNREACHABLE,
        subtitle: (err && err.message) || MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  async function handleApproveLeave(leave) {
    setActionId(leave.id);
    try {
      const endpoint =
        leave.leaveType === 'teacher'
          ? `/teachers/leave/${leave.id}/approve`
          : `/attendance/leave/${leave.id}/approve`;
      await api.put(endpoint, {});
      setToast({
        open: true,
        title: 'Leave Approved',
        subtitle: `${leave.applicantName}'s leave request has been approved.`,
        tone: 'success',
      });
      await loadSummary();
    } catch (err) {
      setToast({
        open: true,
        title: MESSAGES.UPDATE_FAILED,
        subtitle: (err && err.message) || MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
      });
    } finally {
      setActionId('');
    }
  }

  async function handleApproveExam(exam) {
    setActionId(exam.id);
    try {
      await api.post(`/exams/${exam.id}/publish`, {});
      setToast({
        open: true,
        title: 'Exam Approved',
        subtitle: `${exam.name} has been published.`,
        tone: 'success',
      });
      await loadSummary();
    } catch (err) {
      setToast({
        open: true,
        title: MESSAGES.UPDATE_FAILED,
        subtitle: (err && err.message) || MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
      });
    } finally {
      setActionId('');
    }
  }

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Principal Dashboard{user.name ? ` — ${user.name}` : ''}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Academic operations, attendance overview, leave approvals, and exam schedule.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadSummary}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-sm font-medium text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('students')}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-[10px] bg-[#1E40AF] text-white text-sm font-medium hover:bg-blue-800 transition-colors"
          >
            <LayersIcon className="w-4 h-4" />
            <span>View All Classes</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatsCard
          label="Present Today"
          value={stats.presentToday}
          trend="Students"
          trendTone="positive"
          Icon={CheckCircleIcon}
          accent="green"
          loading={loading}
          onClick={() => onNavigate && onNavigate('attendance-report')}
        />
        <StatsCard
          label="Absent Today"
          value={stats.absentToday}
          trend="Students"
          trendTone="amber"
          Icon={CalendarIcon}
          accent="amber"
          loading={loading}
          onClick={() => onNavigate && onNavigate('absent-alerts')}
        />
        <StatsCard
          label="Teachers Present"
          value={stats.teachersPresent}
          trend="Faculty"
          trendTone="positive"
          Icon={UsersIcon}
          accent="blue"
          loading={loading}
          onClick={() => onNavigate && onNavigate('teacher-report')}
        />
        <StatsCard
          label="Pending Leaves"
          value={stats.pendingLeaves}
          trend="Needs review"
          trendTone={stats.pendingLeaves > 0 ? 'amber' : 'neutral'}
          Icon={ClipboardListIcon}
          accent="amber"
          loading={loading}
          onClick={() => onNavigate && onNavigate('teacher-leave')}
        />
        <StatsCard
          label="Upcoming Exams"
          value={stats.upcomingExams}
          trend="Schedule"
          trendTone="neutral"
          Icon={ClipboardListIcon}
          accent="blue"
          loading={loading}
          onClick={() => onNavigate && onNavigate('exams')}
        />
        <StatsCard
          label="Pending Homework"
          value={stats.pendingHomework}
          trend="Active"
          trendTone="neutral"
          Icon={LayersIcon}
          accent="blue"
          loading={loading}
          onClick={() => onNavigate && onNavigate('homework')}
        />
      </div>

      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Pending Leave Requests
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Approve teacher and student leave applications.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('notices')}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[10px] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <BellIcon className="w-4 h-4" />
              <span>Approve Notice</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('exams')}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[10px] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ClipboardListIcon className="w-4 h-4" />
              <span>Approve Exam</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
            {MESSAGES.LOADING}
          </div>
        ) : leaveRequests.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <ClipboardListIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">No data yet</h3>
              <p className="text-sm text-[var(--text-secondary)] mt-0.5">
                There are no pending leave requests right now.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('teacher-leave')}
              className="px-4 h-10 rounded-[10px] bg-[#1E40AF] text-white text-sm font-medium hover:bg-blue-800 transition-colors"
            >
              View Leave History
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-xs font-semibold uppercase text-[var(--text-secondary)]">
                  <th className="py-3 px-4">Applicant</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Dates</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-sm">
                {leaveRequests.map((leave) => (
                  <tr
                    key={leave.id}
                    className="hover:bg-blue-50/50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <p className="font-medium text-[var(--text-primary)]">{leave.applicantName}</p>
                      <p className="text-xs text-[var(--text-secondary)]">{leave.subtitle}</p>
                    </td>
                    <td className="py-3 px-4 capitalize text-[var(--text-secondary)]">
                      {leave.leaveType}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">
                      {formatDate(leave.fromDate)} – {formatDate(leave.toDate)}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)] max-w-xs truncate">
                      {leave.reason}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-50 text-[#EA580C] dark:bg-orange-950 dark:text-orange-300">
                        {leave.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={actionId === leave.id}
                        onClick={() => handleApproveLeave(leave)}
                        className="px-3.5 h-9 rounded-[10px] bg-[#16A34A] text-white text-xs font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors"
                      >
                        {actionId === leave.id ? 'Approving...' : 'Approve Leave'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Upcoming Exams</h2>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('exams')}
              className="text-xs font-semibold text-[#1E40AF] hover:underline"
            >
              View All
            </button>
          </div>
          {upcomingExams.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No data yet.</p>
          ) : (
            <div className="space-y-3">
              {upcomingExams.slice(0, 5).map((exam) => (
                <div
                  key={exam.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--border-color)]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{exam.name}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {exam.className} • {formatDate(exam.examDate)}
                    </p>
                  </div>
                  {exam.status === 'Draft' ? (
                    <button
                      type="button"
                      disabled={actionId === exam.id}
                      onClick={() => handleApproveExam(exam)}
                      className="px-3 h-8 rounded-[10px] bg-[#1E40AF] text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-50"
                    >
                      Approve Exam
                    </button>
                  ) : (
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-[#16A34A]">
                      {exam.status}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Recent Notices</h2>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('notices')}
              className="text-xs font-semibold text-[#1E40AF] hover:underline"
            >
              Approve Notice
            </button>
          </div>
          {notices.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No data yet.</p>
          ) : (
            <div className="space-y-3">
              {notices.map((notice) => (
                <div
                  key={notice.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--border-color)]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{notice.title}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Class: {notice.className} • {formatDate(notice.publishDate)}
                    </p>
                  </div>
                  <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#1E40AF]">
                    {notice.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Toast
        open={toast.open}
        title={toast.title}
        subtitle={toast.subtitle}
        tone={toast.tone}
        onRetry={toast.tone === 'error' ? loadSummary : undefined}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
