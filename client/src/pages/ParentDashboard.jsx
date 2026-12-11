import React, { useCallback, useEffect, useState } from 'react';
import StatsCard from '../components/StatsCard';
import Toast from '../components/Toast';
import {
  BarChartIcon,
  BellIcon,
  CalendarIcon,
  ClipboardListIcon,
  RefreshIcon,
  UsersIcon,
  WalletIcon,
} from '../components/Icons';
import { MESSAGES } from '../constants/messages';
import {
  getChildAttendance,
  getChildFees,
  getChildHomework,
  getChildNotices,
  getChildResults,
  getParentChildren,
} from '../services/parentService';

function formatCurrency(amount) {
  return `Rs ${Number(amount || 0).toLocaleString('en-IN')}`;
}

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ParentDashboard({ sessionData = null, initialSection = 'dashboard' } = {}) {
  const user = (sessionData && sessionData.user) || {};
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [loadingChildren, setLoadingChildren] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [attendance, setAttendance] = useState(null);
  const [fees, setFees] = useState(null);
  const [homework, setHomework] = useState([]);
  const [notices, setNotices] = useState([]);
  const [results, setResults] = useState(null);
  const [toast, setToast] = useState({ open: false, title: '', subtitle: '', tone: 'error' });

  const loadChildren = useCallback(async () => {
    setLoadingChildren(true);
    try {
      const res = await getParentChildren();
      const list = Array.isArray(res && res.data) ? res.data : [];
      setChildren(list);
      if (list.length > 0) {
        setSelectedChildId((prev) => {
          const exists = list.some((c) => String(c._id) === String(prev));
          return exists ? prev : String(list[0]._id);
        });
      } else {
        setSelectedChildId('');
      }
    } catch (err) {
      if (err && (err.isAuthError || err.status === 401)) return;
      setToast({
        open: true,
        title: (err && err.message) || MESSAGES.SERVER_UNREACHABLE,
        subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
      });
    } finally {
      setLoadingChildren(false);
    }
  }, []);

  const loadChildData = useCallback(async (studentId) => {
    if (!studentId) return;
    setLoadingDetails(true);
    try {
      const [attRes, feeRes, hwRes, noticeRes, resRes] = await Promise.all([
        getChildAttendance(studentId),
        getChildFees(studentId),
        getChildHomework(studentId),
        getChildNotices(studentId),
        getChildResults(studentId),
      ]);
      setAttendance((attRes && attRes.data) || null);
      setFees((feeRes && feeRes.data) || null);
      setHomework(Array.isArray(hwRes && hwRes.data) ? hwRes.data : []);
      setNotices(Array.isArray(noticeRes && noticeRes.data) ? noticeRes.data : []);
      setResults((resRes && resRes.data) || null);
    } catch (err) {
      if (err && (err.isAuthError || err.status === 401)) return;
      setToast({
        open: true,
        title: (err && err.message) || MESSAGES.SERVER_UNREACHABLE,
        subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
      });
    } finally {
      setLoadingDetails(false);
    }
  }, []);

  useEffect(() => {
    loadChildren();
  }, [loadChildren]);

  useEffect(() => {
    if (selectedChildId) {
      loadChildData(selectedChildId);
    }
  }, [selectedChildId, loadChildData]);

  const selectedChild = children.find((c) => String(c._id) === String(selectedChildId)) || null;
  const isLoading = loadingChildren || loadingDetails;

  const showSection = (sectionKey) => {
    if (!initialSection || initialSection === 'dashboard' || initialSection === 'my-children') {
      return true;
    }
    return initialSection === sectionKey;
  };

  if (initialSection === 'parent-profile') {
    return (
      <div className="space-y-6 pb-20 md:pb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Parent Profile</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Your account details and linked children.
          </p>
        </div>
        <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">Name</p>
              <p className="text-base font-semibold text-[var(--text-primary)] mt-1">{user.name || 'Parent'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">Mobile</p>
              <p className="text-base font-semibold text-[var(--text-primary)] mt-1">{user.mobile || '-'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">Email</p>
              <p className="text-base font-semibold text-[var(--text-primary)] mt-1">{user.email || '-'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">Linked Children</p>
              <p className="text-base font-semibold text-[var(--text-primary)] mt-1">{children.length}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Parent Portal{user.name ? ` — ${user.name}` : ''}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            {selectedChild
              ? `${selectedChild.student_name} • ${String(selectedChild.class_name || '').toLowerCase().startsWith('class') ? selectedChild.class_name : `Class ${selectedChild.class_name}`}${selectedChild.section ? `-${selectedChild.section}` : ''}`
              : 'View your child’s attendance, fees, homework, notices, and exam results.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {children.length > 1 ? (
            <select
              aria-label="Select Child"
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
              className="h-10 px-3 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-sm font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
            >
              {children.map((child) => (
                <option key={child._id} value={child._id}>
                  {child.student_name} ({child.class_name}
                  {child.section ? `-${child.section}` : ''})
                </option>
              ))}
            </select>
          ) : null}

          <button
            type="button"
            onClick={() => (selectedChildId ? loadChildData(selectedChildId) : loadChildren())}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-[10px] border border-[var(--border-color)] bg-[var(--bg-card)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {!loadingChildren && children.length === 0 ? (
        <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center mx-auto mb-3">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">No Children Linked</h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            No student records are linked to your parent account yet. Please contact the school office.
          </p>
        </div>
      ) : (
        <>
          {/* Top 4 Child-Scoped Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard
              label="Attendance"
              value={attendance ? `${attendance.attendancePercent}%` : '0%'}
              trend={attendance ? `${attendance.presentCount}/${attendance.totalDays} days present` : 'No records'}
              trendTone="positive"
              Icon={CalendarIcon}
              accent="green"
              loading={isLoading}
            />
            <StatsCard
              label="Fees Due"
              value={fees ? formatCurrency(fees.dueAmount) : 'Rs 0'}
              trend={fees ? `Paid ${formatCurrency(fees.paidAmount)} of ${formatCurrency(fees.totalFee)}` : 'No fee record'}
              trendTone={fees && fees.dueAmount > 0 ? 'amber' : 'positive'}
              Icon={WalletIcon}
              accent="amber"
              loading={isLoading}
            />
            <StatsCard
              label="Homework"
              value={homework.length}
              trend={homework.length ? `${homework.length} active assignments` : 'No homework'}
              trendTone="neutral"
              Icon={ClipboardListIcon}
              accent="blue"
              loading={isLoading}
            />
            <StatsCard
              label="Last Exam"
              value={results && results.exam ? `${results.percentage}%` : 'Pending'}
              trend={results && results.exam ? results.exam.name : 'No results published'}
              trendTone="positive"
              Icon={BarChartIcon}
              accent="blue"
              loading={isLoading}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {showSection('parent-fees') ? (
              <section className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[var(--text-primary)]">Child Fee Summary</h2>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                    {selectedChild ? selectedChild.student_name : ''}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
                    <p className="text-xs text-[var(--text-muted)]">Total</p>
                    <p className="text-sm font-bold text-[var(--text-primary)] mt-1">
                      {formatCurrency(fees && fees.totalFee)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
                    <p className="text-xs text-[var(--text-muted)]">Paid</p>
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                      {formatCurrency(fees && fees.paidAmount)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
                    <p className="text-xs text-[var(--text-muted)]">Due</p>
                    <p className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-1">
                      {formatCurrency(fees && fees.dueAmount)}
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">Payment History</p>
                  {fees && Array.isArray(fees.payments) && fees.payments.length > 0 ? (
                    fees.payments.slice(0, 5).map((p) => (
                      <div
                        key={p._id}
                        className="flex items-center justify-between py-2 px-3 rounded-xl bg-[var(--bg-surface)] text-sm"
                      >
                        <div>
                          <p className="font-semibold text-[var(--text-primary)]">{p.receiptNo || 'Receipt'}</p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {formatDate(p.paymentDate)} • {p.paymentMode}
                          </p>
                        </div>
                        <span className="font-bold text-[var(--text-primary)]">{formatCurrency(p.amountPaid)}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-[var(--text-muted)]">No payments recorded yet.</p>
                  )}
                </div>
              </section>
            ) : null}

            {showSection('parent-attendance') ? (
              <section className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[var(--text-primary)]">Recent Attendance</h2>
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    {attendance ? `${attendance.presentCount} Present / ${attendance.absentCount} Absent` : ''}
                  </span>
                </div>
                {attendance && Array.isArray(attendance.records) && attendance.records.length > 0 ? (
                  <div className="space-y-2">
                    {attendance.records.slice(0, 5).map((rec) => (
                      <div
                        key={rec._id}
                        className="flex items-center justify-between py-2 px-3 rounded-xl bg-[var(--bg-surface)] text-sm"
                      >
                        <span className="text-[var(--text-primary)] font-medium">{formatDate(rec.date)}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            String(rec.status).toLowerCase() === 'present'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">No attendance records available.</p>
                )}
              </section>
            ) : null}

            {showSection('homework') ? (
              <section className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] p-5 space-y-4">
                <h2 className="text-base font-bold text-[var(--text-primary)]">Homework</h2>
                {homework.length > 0 ? (
                  <div className="space-y-2.5">
                    {homework.slice(0, 5).map((hw) => (
                      <div key={hw._id} className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--primary)]">{hw.subject}</span>
                          <span className="text-xs text-[var(--text-muted)]">Due {formatDate(hw.dueDate)}</span>
                        </div>
                        <p className="text-sm font-semibold text-[var(--text-primary)] mt-1">{hw.title}</p>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-2">{hw.description}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">No homework assigned for this class.</p>
                )}
              </section>
            ) : null}

            {showSection('notices') ? (
              <section className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <BellIcon className="w-4 h-4 text-[var(--primary)]" />
                  <h2 className="text-base font-bold text-[var(--text-primary)]">Notices</h2>
                </div>
                {notices.length > 0 ? (
                  <div className="space-y-2.5">
                    {notices.slice(0, 5).map((n) => (
                      <div key={n._id} className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[var(--text-primary)]">{n.title}</p>
                          <span className="text-xs text-[var(--text-muted)]">{formatDate(n.publishDate)}</span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] mt-1">{n.message}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">No notices at this time.</p>
                )}
              </section>
            ) : null}
          </div>

          {showSection('results') ? (
            <section className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--text-primary)]">Exam Results</h2>
                {results && results.exam ? (
                  <span className="text-xs font-semibold text-[var(--primary)]">
                    {results.exam.name} ({results.percentage}%)
                  </span>
                ) : null}
              </div>
              {results && Array.isArray(results.subjects) && results.subjects.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {results.subjects.map((sub) => (
                    <div
                      key={sub._id}
                      className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] flex items-center justify-between"
                    >
                      <span className="text-sm font-medium text-[var(--text-primary)]">{sub.subject}</span>
                      <span className="text-sm font-bold text-[var(--text-primary)]">
                        {sub.isAbsent ? 'Absent' : `${sub.marksObtained}/${sub.totalMarks}`}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">No exam results published yet.</p>
              )}
            </section>
          ) : null}
        </>
      )}

      <Toast
        open={toast.open}
        title={toast.title}
        subtitle={toast.subtitle}
        tone={toast.tone}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
