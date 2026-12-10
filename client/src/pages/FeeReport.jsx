import React, { useCallback, useEffect, useState } from 'react';
import ReportCard from '../components/ReportCard';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  RefreshIcon,
  UsersIcon,
  WalletIcon,
} from '../components/Icons';
import {
  getClassWiseFeeReport,
  getDailyFeeReport,
  getFeeReportSummary,
  getModeWiseFeeReport,
} from '../services/feeService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatDateTime(dateVal) {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getTodayInputDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function FeeReport() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [dailyDate, setDailyDate] = useState(getTodayInputDate());

  const [filterError, setFilterError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);

  const [summary, setSummary] = useState({
    totalCollection: 0,
    totalDue: 0,
    totalStudents: 0,
    paidCount: 0,
    dueCount: 0,
    paymentCount: 0,
  });
  const [classWise, setClassWise] = useState([]);
  const [modeWise, setModeWise] = useState([]);
  const [dailyReport, setDailyReport] = useState({
    date: getTodayInputDate(),
    totalCollection: 0,
    count: 0,
    payments: [],
  });

  const loadReports = useCallback(async ({ from = '', to = '', date = '' } = {}) => {
    setLoading(true);
    setLoadError('');
    try {
      const [summaryRes, classRes, modeRes, dailyRes] = await Promise.all([
        getFeeReportSummary({ from, to }),
        getClassWiseFeeReport({ from, to }),
        getModeWiseFeeReport({ from, to }),
        getDailyFeeReport(date),
      ]);

      setSummary(
        (summaryRes && summaryRes.data) || {
          totalCollection: 0,
          totalDue: 0,
          totalStudents: 0,
          paidCount: 0,
          dueCount: 0,
          paymentCount: 0,
        }
      );
      setClassWise(
        classRes && classRes.data && Array.isArray(classRes.data.classes)
          ? classRes.data.classes
          : []
      );
      setModeWise(
        modeRes && modeRes.data && Array.isArray(modeRes.data.modes)
          ? modeRes.data.modes
          : []
      );
      setDailyReport(
        (dailyRes && dailyRes.data) || {
          date,
          totalCollection: 0,
          count: 0,
          payments: [],
        }
      );
    } catch (err) {
      setLoadError(err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports({ from: '', to: '', date: getTodayInputDate() });
  }, [loadReports]);

  function handleApplyFilter(e) {
    e.preventDefault();
    if (fromDate && toDate && fromDate > toDate) {
      setFilterError('From date, To date se badi nahi ho sakti');
      return;
    }
    setFilterError('');
    loadReports({ from: fromDate, to: toDate, date: dailyDate });
  }

  function handleResetFilter() {
    const today = getTodayInputDate();
    setFromDate('');
    setToDate('');
    setDailyDate(today);
    setFilterError('');
    loadReports({ from: '', to: '', date: today });
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Fee Collection Report</h2>
        <p className="text-sm text-slate-500 mt-1">
          Total collection, due summary, class-wise aur payment mode-wise report
        </p>
      </div>

      <form
        onSubmit={handleApplyFilter}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="report-from-date" className={LABEL_CLASS}>
              From Date
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                <CalendarIcon className="w-[18px] h-[18px]" />
              </span>
              <input
                id="report-from-date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="report-to-date" className={LABEL_CLASS}>
              To Date
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                <CalendarIcon className="w-[18px] h-[18px]" />
              </span>
              <input
                id="report-to-date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {filterError ? (
          <p className="text-xs font-medium text-red-600" role="alert">
            {filterError}
          </p>
        ) : null}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Load ho raha hai...' : 'Report Dekho'}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleResetFilter}
            className="w-full sm:w-auto h-[44px] px-5 rounded-[10px] text-slate-600 hover:bg-slate-50 text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            Reset Filter
          </button>
        </div>
      </form>

      {loadError ? (
        <div
          className="bg-red-50 rounded-2xl border border-red-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          role="alert"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertCircleIcon className="w-[18px] h-[18px]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-red-600">{loadError}</p>
              <p className="text-xs text-slate-500 mt-0.5">Server chal raha hai? Check karo</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadReports({ from: fromDate, to: toDate, date: dailyDate })}
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <RefreshIcon className="w-[18px] h-[18px]" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <ReportCard
          title="Total Collection"
          value={formatCurrency(summary.totalCollection)}
          subtitle={`${summary.paymentCount || 0} payments received`}
          badge="Collected"
          tone="primary"
          Icon={WalletIcon}
        />
        <ReportCard
          title="Total Due"
          value={formatCurrency(summary.totalDue)}
          subtitle={`Total Students: ${summary.totalStudents || 0}`}
          badge="Pending"
          tone="amber"
          Icon={UsersIcon}
        />
        <ReportCard
          title="Paid Students"
          value={String(summary.paidCount || 0)}
          subtitle="Full fee jama ho chuki hai"
          badge="Paid"
          tone="green"
          Icon={CheckCircleIcon}
        />
        <ReportCard
          title="Due Students"
          value={String(summary.dueCount || 0)}
          subtitle="Fee abhi baki hai"
          badge="Due"
          tone="red"
          Icon={AlertCircleIcon}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">Class-wise Collection</h3>
            <span className="text-xs font-medium text-slate-500">
              {classWise.length} classes
            </span>
          </div>

          {classWise.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 text-center">
              Koi class-wise data nahi mila
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 text-sm font-semibold border-b border-slate-200">
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Students</th>
                    <th className="px-4 py-3">Collection</th>
                    <th className="px-4 py-3">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {classWise.map((row) => (
                    <tr
                      key={row.className}
                      className="bg-white border-b border-slate-100 hover:bg-slate-50 text-sm text-slate-700"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">{row.className}</td>
                      <td className="px-4 py-3">{row.studentCount}</td>
                      <td className="px-4 py-3 font-semibold text-green-600">
                        {formatCurrency(row.totalCollection)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-red-600">
                        {formatCurrency(row.totalDue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">Mode-wise Collection</h3>
            <span className="text-xs font-medium text-slate-500">Cash / UPI / Card</span>
          </div>

          {modeWise.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 text-center">
              Koi mode-wise data nahi mila
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 text-sm font-semibold border-b border-slate-200">
                    <th className="px-4 py-3">Payment Mode</th>
                    <th className="px-4 py-3">Payments</th>
                    <th className="px-4 py-3">Total Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {modeWise.map((row) => (
                    <tr
                      key={row.paymentMode}
                      className="bg-white border-b border-slate-100 hover:bg-slate-50 text-sm text-slate-700"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">{row.paymentMode}</td>
                      <td className="px-4 py-3">{row.count}</td>
                      <td className="px-4 py-3 font-semibold text-blue-700">
                        {formatCurrency(row.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Aaj ki Collection</h3>
            <p className="text-xs text-slate-500">
              Date: {dailyReport.date} | Total: {formatCurrency(dailyReport.totalCollection)} (
              {dailyReport.count} receipts)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="report-daily-date" className="text-sm font-medium text-slate-700">
              Date:
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                <CalendarIcon className="w-[18px] h-[18px]" />
              </span>
              <input
                id="report-daily-date"
                type="date"
                value={dailyDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setDailyDate(next);
                  loadReports({ from: fromDate, to: toDate, date: next });
                }}
                className="h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>
          </div>
        </div>

        {!dailyReport.payments || dailyReport.payments.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 text-center">
            Is date par koi fee collection nahi hui
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-sm font-semibold border-b border-slate-200">
                  <th className="px-4 py-3">Receipt No</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Amount</th>
                </tr>
              </thead>
              <tbody>
                {dailyReport.payments.map((p) => (
                  <tr
                    key={p._id || p.receiptNo}
                    className="bg-white border-b border-slate-100 hover:bg-slate-50 text-sm text-slate-700"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">{p.receiptNo}</td>
                    <td className="px-4 py-3">
                      {p.student_name || '-'}
                      {p.admission_no ? (
                        <span className="text-xs text-slate-500"> ({p.admission_no})</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{p.class_name || '-'}</td>
                    <td className="px-4 py-3">{p.paymentMode}</td>
                    <td className="px-4 py-3">{formatDateTime(p.paymentDate)}</td>
                    <td className="px-4 py-3 font-semibold text-green-600">
                      {formatCurrency(p.amountPaid)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
