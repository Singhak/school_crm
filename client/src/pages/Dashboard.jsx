import React, { useCallback, useEffect, useState } from 'react';
import StatsCard from '../components/StatsCard';
import {
  AlertCircleIcon,
  BarChartIcon,
  BellIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  RefreshIcon,
  UsersIcon,
  WalletIcon,
} from '../components/Icons';
import {
  getCharts,
  getDashboardSummary,
  getRecent,
} from '../services/dashboardService';

function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatDateDisplay(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getTodayYMD() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const FILTER_OPTIONS = [
  { id: 'today', label: 'Today', days: 1 },
  { id: '7d', label: 'Last 7 Days', days: 7 },
  { id: '30d', label: 'Last 30 Days', days: 30 },
];

function EmptyBlock({ title = 'Abhi koi data nahi hai', subtitle = '' }) {
  return (
    <div className="py-8 px-4 text-center flex flex-col items-center justify-center">
      <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
        <ClipboardListIcon className="w-5 h-5" />
      </div>
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {subtitle ? <p className="text-xs text-slate-500 mt-1">{subtitle}</p> : null}
    </div>
  );
}

function FeesBarChart({ data = [], loading = false }) {
  const hasAnyFees = data.some((d) => Number(d.amount) > 0);
  const maxVal = Math.max(...data.map((d) => Number(d.amount) || 0), 1);

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-[18px] font-semibold text-slate-900">
            Fees Collection (Last 7 Days)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Daily fee collection trend</p>
        </div>
        <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
          <BarChartIcon className="w-[18px] h-[18px]" />
        </div>
      </div>

      {loading ? (
        <div className="h-48 flex items-center justify-center text-sm text-slate-500">
          Loading chart...
        </div>
      ) : !hasAnyFees ? (
        <EmptyBlock
          title="Abhi koi data nahi hai"
          subtitle="Pichle 7 din me koi fee collection record nahi mila"
        />
      ) : (
        <div className="h-52 flex items-end justify-between gap-2 pt-6 pb-1 px-1">
          {data.map((item) => {
            const amount = Number(item.amount) || 0;
            const heightPct = Math.max(amount > 0 ? 10 : 3, Math.round((amount / maxVal) * 100));
            return (
              <div
                key={item.date}
                className="flex-1 min-w-0 flex flex-col items-center justify-end h-full group"
              >
                <span className="text-[11px] font-semibold text-slate-700 mb-1.5 truncate max-w-full">
                  {amount > 0 ? formatCurrency(amount) : '₹0'}
                </span>
                <div className="w-full max-w-[40px] flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-200 ${
                      amount > 0
                        ? 'bg-blue-700 group-hover:bg-blue-800'
                        : 'bg-slate-200'
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`${item.label}: ${formatCurrency(amount)}`}
                  />
                </div>
                <span className="text-[11px] text-slate-500 mt-2 truncate max-w-full">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function AttendanceLineChart({ data = [], loading = false }) {
  const hasAnyAtt = data.some((d) => Number(d.totalMarked) > 0);
  const width = 420;
  const height = 150;
  const padX = 24;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = data.map((item, idx) => {
    const x =
      data.length > 1 ? padX + (idx / (data.length - 1)) * plotW : padX + plotW / 2;
    const pct = Math.min(100, Math.max(0, Number(item.percentage) || 0));
    const y = padY + plotH - (pct / 100) * plotH;
    return { ...item, x, y, pct };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-[18px] font-semibold text-slate-900">
            Attendance (Last 7 Days)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Daily student attendance %</p>
        </div>
        <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
          <CheckCircleIcon className="w-[18px] h-[18px]" />
        </div>
      </div>

      {loading ? (
        <div className="h-48 flex items-center justify-center text-sm text-slate-500">
          Loading chart...
        </div>
      ) : !hasAnyAtt ? (
        <EmptyBlock
          title="Abhi koi data nahi hai"
          subtitle="Pichle 7 din me koi attendance mark nahi hui"
        />
      ) : (
        <div>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-40 overflow-visible"
            role="img"
            aria-label="Attendance Last 7 Days Line Chart"
          >
            {[0, 50, 100].map((tick) => {
              const y = padY + plotH - (tick / 100) * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={width - padX}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={4}
                    y={y + 4}
                    fontSize="10"
                    fill="#64748B"
                  >
                    {tick}%
                  </text>
                </g>
              );
            })}

            {points.length > 1 ? (
              <polyline
                fill="none"
                stroke="#1E40AF"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePoints}
              />
            ) : null}

            {points.map((p) => (
              <g key={p.date}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4.5"
                  fill="#FFFFFF"
                  stroke="#1E40AF"
                  strokeWidth="2.5"
                />
                <text
                  x={p.x}
                  y={p.y - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fill="#0F172A"
                >
                  {p.totalMarked > 0 ? `${p.pct}%` : '-'}
                </text>
              </g>
            ))}
          </svg>
          <div className="flex items-center justify-between gap-1 px-2 mt-1">
            {points.map((p) => (
              <span
                key={p.date}
                className="text-[11px] text-slate-500 text-center flex-1 truncate"
              >
                {p.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default function Dashboard({ onNavigate }) {
  const [range, setRange] = useState('today');
  const [selectedDate, setSelectedDate] = useState(getTodayYMD());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [summary, setSummary] = useState({
    totalStudents: 0,
    presentToday: 0,
    feesCollectedToday: 0,
    totalTeachers: 0,
    presentTeachers: 0,
    pendingFees: 0,
    avgAttendancePercent: 0,
    hasActivityData: true,
  });

  const [recent, setRecent] = useState({
    recentAdmissions: [],
    recentFeePayments: [],
    recentAbsent: [],
    upcomingExams: [],
  });

  const [charts, setCharts] = useState({
    feesChart: [],
    attendanceChart: [],
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const filterOpt = FILTER_OPTIONS.find((f) => f.id === range) || FILTER_OPTIONS[0];
      const [summaryRes, recentRes, chartsRes] = await Promise.all([
        getDashboardSummary({
          date: selectedDate,
          range: filterOpt.id,
          days: filterOpt.days,
        }),
        getRecent({ limit: 5 }),
        getCharts({ days: 7, date: selectedDate }),
      ]);

      setSummary((summaryRes && summaryRes.data) || {});
      setRecent((recentRes && recentRes.data) || {});
      setCharts((chartsRes && chartsRes.data) || {});
    } catch (err) {
      setError(
        err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo'
      );
    } finally {
      setLoading(false);
    }
  }, [range, selectedDate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const navigate = (tabId) => {
    if (typeof onNavigate === 'function') {
      onNavigate(tabId);
    }
  };

  const rangeLabel =
    range === '7d' ? 'Last 7 Days' : range === '30d' ? 'Last 30 Days' : 'Today';

  return (
    <div className="space-y-6">
      {error ? (
        <div
          className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          role="alert"
        >
          <div>
            <p className="text-sm font-semibold text-red-700">{error}</p>
            <p className="text-xs text-red-600 mt-0.5">Server chal raha hai? Check karo</p>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      {/* Date Filter Bar */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Date Filter">
          {FILTER_OPTIONS.map((opt) => {
            const active = range === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`h-[44px] px-4 rounded-[10px] text-sm font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Select Date"
              className="h-[44px] w-full sm:w-auto pl-10 pr-3 rounded-[10px] border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700 bg-white"
            />
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="h-[44px] px-4 rounded-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4 text-slate-500" />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {/* Stats Cards (Upar) */}
      <section aria-label="Dashboard Stats">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          <StatsCard
            label="Total Students"
            value={summary.totalStudents ?? 0}
            subtitle="Active students"
            Icon={UsersIcon}
            loading={loading}
            onClick={() => navigate('students')}
          />
          <StatsCard
            label={range === 'today' ? 'Present Today' : `Present (${rangeLabel})`}
            value={summary.presentToday ?? 0}
            subtitle="Click to mark attendance"
            Icon={CheckCircleIcon}
            loading={loading}
            onClick={() => navigate('attendance')}
          />
          <StatsCard
            label={range === 'today' ? 'Fees Collected Today' : `Fees (${rangeLabel})`}
            value={formatCurrency(summary.feesCollectedToday)}
            subtitle="Click for fee reports"
            Icon={WalletIcon}
            loading={loading}
            onClick={() => navigate('fee-report')}
          />
          <StatsCard
            label="Total Teachers"
            value={summary.totalTeachers ?? 0}
            subtitle="Active staff"
            Icon={UsersIcon}
            loading={loading}
            onClick={() => navigate('teachers')}
          />
          <StatsCard
            label={range === 'today' ? 'Present Teachers' : `Teachers Present (${rangeLabel})`}
            value={summary.presentTeachers ?? 0}
            subtitle="Teacher attendance"
            Icon={CheckCircleIcon}
            loading={loading}
            onClick={() => navigate('teacher-report')}
          />
          <StatsCard
            label="Pending Fees"
            value={formatCurrency(summary.pendingFees)}
            subtitle="Total fee due"
            Icon={AlertCircleIcon}
            accent="amber"
            loading={loading}
            onClick={() => navigate('fee-due')}
          />
          <StatsCard
            label="Avg Attendance %"
            value={`${summary.avgAttendancePercent ?? 0}%`}
            subtitle={rangeLabel}
            Icon={BarChartIcon}
            loading={loading}
            onClick={() => navigate('attendance-report')}
          />
        </div>
      </section>

      {/* Empty State Banner for Selected Date with No Activity */}
      {!loading && !error && summary.hasActivityData === false ? (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <EmptyBlock
            title="Abhi koi data nahi hai"
            subtitle={`${formatDateDisplay(selectedDate)} (${rangeLabel}) ke liye koi attendance ya fee activity nahi mili`}
          />
        </section>
      ) : null}

      {/* Charts (Beech Me) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5" aria-label="Dashboard Charts">
        <FeesBarChart data={charts.feesChart || []} loading={loading} />
        <AttendanceLineChart data={charts.attendanceChart || []} loading={loading} />
      </section>

      {/* Recent Lists (Neeche) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5" aria-label="Recent Lists">
        {/* Recent Admissions */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[18px] font-semibold text-slate-900">Recent Admissions</h2>
            <button
              type="button"
              onClick={() => navigate('students')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              View All
            </button>
          </div>
          {loading ? (
            <p className="text-sm text-slate-500 py-4">Loading...</p>
          ) : !recent.recentAdmissions || recent.recentAdmissions.length === 0 ? (
            <EmptyBlock title="Abhi koi data nahi hai" subtitle="Koi naya admission nahi mila" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.recentAdmissions.slice(0, 5).map((item) => (
                <li
                  key={item._id}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.studentName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Class {item.className} {item.section ? `- ${item.section}` : ''} • {item.admissionNo}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500 shrink-0">
                    {formatDateDisplay(item.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Fee Payments */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[18px] font-semibold text-slate-900">Recent Fee Payments</h2>
            <button
              type="button"
              onClick={() => navigate('fee-report')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              View All
            </button>
          </div>
          {loading ? (
            <p className="text-sm text-slate-500 py-4">Loading...</p>
          ) : !recent.recentFeePayments || recent.recentFeePayments.length === 0 ? (
            <EmptyBlock title="Abhi koi data nahi hai" subtitle="Koi fee payment nahi mila" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.recentFeePayments.slice(0, 5).map((item) => (
                <li
                  key={item._id}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.studentName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {item.receiptNo} • {item.paymentMode} • {formatDateDisplay(item.paymentDate)}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-green-600 shrink-0">
                    {formatCurrency(item.amountPaid)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Absent */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[18px] font-semibold text-slate-900">Recent Absent</h2>
            <button
              type="button"
              onClick={() => navigate('absent-alerts')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              View All
            </button>
          </div>
          {loading ? (
            <p className="text-sm text-slate-500 py-4">Loading...</p>
          ) : !recent.recentAbsent || recent.recentAbsent.length === 0 ? (
            <EmptyBlock title="Abhi koi data nahi hai" subtitle="Koi absent student nahi mila" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.recentAbsent.slice(0, 5).map((item) => (
                <li
                  key={item._id}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.studentName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Class {item.className} {item.section ? `- ${item.section}` : ''} •{' '}
                      {formatDateDisplay(item.date)}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 shrink-0">
                    Absent
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Upcoming Exams */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[18px] font-semibold text-slate-900">Upcoming Exams</h2>
            <button
              type="button"
              onClick={() => navigate('exams')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              View All
            </button>
          </div>
          {loading ? (
            <p className="text-sm text-slate-500 py-4">Loading...</p>
          ) : !recent.upcomingExams || recent.upcomingExams.length === 0 ? (
            <EmptyBlock title="Abhi koi data nahi hai" subtitle="Koi upcoming exam nahi hai" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.upcomingExams.slice(0, 5).map((item) => (
                <li
                  key={item._id}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Class {item.className} • {item.subjectCount} Subjects
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 shrink-0">
                    {formatDateDisplay(item.examDate)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
