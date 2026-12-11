import React, { useCallback, useEffect, useState } from 'react';
import ReportCard from '../components/ReportCard';
import StudentCard from '../components/StudentCard';
import Pagination from '../components/Pagination';
import Toast from '../components/Toast';
import ViewModeToggle from '../components/ViewModeToggle';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  LayersIcon,
  SearchIcon,
  UsersIcon,
} from '../components/Icons';
import { SERVER_ERROR_MSG } from '../services/api';
import { getStudents } from '../services/studentService';
import { MESSAGES } from '../constants/messages';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export default function StudentList({ onGoToEnquiries, onSelectStudent }) {
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [toastOpen, setToastOpen] = useState(false);
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('studentViewMode') === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  function handleViewModeChange(mode) {
    setViewMode(mode);
    try {
      localStorage.setItem('studentViewMode', mode);
    } catch {
      // ignore storage errors
    }
  }

  useEffect(() => {
    setPage(1);
  }, [search]);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setToastOpen(false);
    try {
      const res = await getStudents({ search, page, limit });
      setStudents(Array.isArray(res.data) ? res.data : []);
      if (res && res.stats) {
        setStats(res.stats);
      }
      if (res && res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      if (err && (err.isAuthError || err.status === 401)) {
        return;
      }
      setStudents([]);
      setStats(null);
      setPagination({ total: 0, totalPages: 0 });
      setToastOpen(true);
    } finally {
      setLoading(false);
    }
  }, [search, page, limit]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const totalStudents = stats ? stats.total : students.length;
  const activeStudents = stats
    ? stats.active
    : students.filter((s) => String(s.status || 'active').toLowerCase() === 'active').length;
  const leftStudents = stats ? stats.left : totalStudents - activeStudents;
  const classCount = stats
    ? stats.classes
    : new Set(students.map((s) => String(s.class_name || '').trim()).filter(Boolean)).size;

  return (
    <div className="space-y-5">
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        aria-label="Student Stats"
      >
        <ReportCard label="Total Students" value={totalStudents} Icon={UsersIcon} />
        <ReportCard label="Active" value={activeStudents} Icon={CheckCircleIcon} />
        <ReportCard label="Classes" value={classCount} Icon={LayersIcon} />
        <ReportCard label="Left / Inactive" value={leftStudents} Icon={AlertCircleIcon} />
      </section>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 min-w-0">
            <label htmlFor="student-search" className={LABEL_CLASS}>
              Search Student
            </label>
            <div className="relative">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="student-search"
                type="text"
                className={INPUT_CLASS}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by student name, admission no., mobile, or class..."
              />
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <p className="text-xs font-medium text-slate-500 sm:hidden">
              <strong className="font-semibold text-slate-700">{students.length}</strong>{' '}
              {students.length === 1 ? 'student' : 'students'}
            </p>
            <ViewModeToggle value={viewMode} onChange={handleViewModeChange} />
          </div>
        </div>
      </div>

      {loading ? (
        <div
          className={
            viewMode === 'list'
              ? 'space-y-3'
              : 'grid grid-cols-1 md:grid-cols-2 gap-5'
          }
        >
          {[1, 2, 3, 4].map((card) => (
            <div
              key={card}
              className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] p-5 space-y-3 animate-pulse"
            >
              <div className="h-4 w-36 rounded bg-[var(--bg-surface)]" />
              <div className="h-3 w-24 rounded bg-[var(--bg-surface)]" />
              <div className="h-9 rounded-[10px] bg-[var(--bg-surface)]" />
            </div>
          ))}
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-12 px-4 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">{MESSAGES.STUDENT_EMPTY_TITLE}</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {search
              ? 'Try changing or resetting your search filter.'
              : 'View the Enquiry List to admit a new student.'}
          </p>
          {search ? (
            <button
              type="button"
              className="mt-4 w-full md:w-auto h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
              onClick={() => setSearch('')}
            >
              Reset Search
            </button>
          ) : onGoToEnquiries ? (
            <button
              type="button"
              className="mt-4 w-full md:w-auto h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
              onClick={onGoToEnquiries}
            >
              View Enquiry List
            </button>
          ) : null}
        </div>
      ) : (
        <section
          className={
            viewMode === 'list'
              ? 'space-y-3'
              : 'grid grid-cols-1 md:grid-cols-2 gap-5'
          }
          aria-label="Student List"
        >
          {students.map((student) => (
            <StudentCard
              key={student._id || student.id}
              student={student}
              onSelect={onSelectStudent}
              viewMode={viewMode}
            />
          ))}
        </section>
      )}
      {!loading && students.length > 0 ? (
        <Pagination
          page={page}
          limit={limit}
          total={pagination.total}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
          itemLabel="students"
        />
      ) : null}
      <Toast
        open={toastOpen}
        title={SERVER_ERROR_MSG}
        subtitle={MESSAGES.SERVER_RETRY_SUBTITLE}
        onRetry={loadStudents}
        onClose={() => setToastOpen(false)}
      />
    </div>
  );
}
