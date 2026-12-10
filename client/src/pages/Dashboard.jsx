import React, { useCallback, useEffect, useState } from 'react';
import ReportCard from '../components/ReportCard';
import {
  AlertCircleIcon,
  BarChartIcon,
  BellIcon,
  ClipboardListIcon,
  LayersIcon,
  RefreshIcon,
  UsersIcon,
  WalletIcon,
} from '../components/Icons';
import { getEnquiries } from '../services/enquiryService';
import { getFeeReportSummary } from '../services/feeService';
import { getStudents } from '../services/studentService';

function formatCurrency(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}

export default function Dashboard({ onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalEnquiries: 0,
    totalStudents: 0,
    totalCollection: 0,
    totalDue: 0,
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [enqRes, stuRes, feeRes] = await Promise.all([
        getEnquiries({}),
        getStudents({}),
        getFeeReportSummary({}),
      ]);

      const enquiries = Array.isArray(enqRes && enqRes.data) ? enqRes.data : [];
      const students = Array.isArray(stuRes && stuRes.data) ? stuRes.data : [];
      const feeSummary = (feeRes && feeRes.data) || {};

      setStats({
        totalEnquiries: enquiries.length,
        totalStudents: students.length,
        totalCollection: Number(feeSummary.totalCollection) || 0,
        totalDue: Number(feeSummary.totalDue) || 0,
      });
    } catch (err) {
      setError(
        err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const quickLinks = [
    {
      id: 'enquiries',
      title: 'Enquiry List',
      subtitle: 'Nayi enquiries aur follow-ups dekho',
      Icon: ClipboardListIcon,
    },
    {
      id: 'students',
      title: 'Student List',
      subtitle: 'Admitted students aur details dekho',
      Icon: UsersIcon,
    },
    {
      id: 'fees',
      title: 'Fee Structure',
      subtitle: 'Class-wise fee structure manage karo',
      Icon: LayersIcon,
    },
    {
      id: 'fee-collect',
      title: 'Fee Collect',
      subtitle: 'Student fee collect aur receipt print karo',
      Icon: WalletIcon,
    },
    {
      id: 'fee-due',
      title: 'Due List',
      subtitle: 'Pending fee aur WhatsApp reminders bhejo',
      Icon: BellIcon,
    },
    {
      id: 'fee-report',
      title: 'Reports',
      subtitle: 'Daily, class-wise aur mode-wise report dekho',
      Icon: BarChartIcon,
    },
  ];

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

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" aria-label="Dashboard Stats">
        <ReportCard
          label="Total Enquiries"
          value={loading ? '...' : stats.totalEnquiries}
          Icon={ClipboardListIcon}
        />
        <ReportCard
          label="Total Students"
          value={loading ? '...' : stats.totalStudents}
          Icon={UsersIcon}
        />
        <ReportCard
          label="Total Collection"
          value={loading ? '...' : formatCurrency(stats.totalCollection)}
          Icon={WalletIcon}
        />
        <ReportCard
          label="Due Amount"
          value={loading ? '...' : formatCurrency(stats.totalDue)}
          Icon={AlertCircleIcon}
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Quick Access</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {quickLinks.map((item) => {
            const Icon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate && onNavigate(item.id)}
                className="text-left bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 p-5 flex items-start gap-4 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-500 mt-0.5">{item.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
