import React, { useCallback, useEffect, useState } from 'react';
import ReportCard from '../components/ReportCard';
import StudentCard from '../components/StudentCard';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  LayersIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
} from '../components/Icons';
import { getStudents } from '../services/studentService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export default function StudentList({ onGoToEnquiries, onSelectStudent }) {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getStudents({ search });
      setStudents(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'Student list lane me error aaya');
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const totalStudents = students.length;
  const activeStudents = students.filter(
    (s) => String(s.status || 'active').toLowerCase() === 'active'
  ).length;
  const leftStudents = totalStudents - activeStudents;
  const classCount = new Set(
    students.map((s) => String(s.class_name || '').trim()).filter(Boolean)
  ).size;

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
            placeholder="Student naam, Admission No, mobile ya class likho"
          />
        </div>
      </div>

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
            onClick={loadStudents}
            className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      {loading ? (
        <p className="text-center text-slate-500 py-8 text-sm">Loading students...</p>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-12 px-4 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Koi Student nahi mila</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {search
              ? 'Search filter badlo ya reset karo.'
              : 'Naya student admit karne ke liye Enquiry List dekho.'}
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
              Enquiry List Dekho
            </button>
          ) : null}
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-label="Student List">
          {students.map((student) => (
            <StudentCard
              key={student._id || student.id}
              student={student}
              onSelect={onSelectStudent}
            />
          ))}
        </section>
      )}
    </div>
  );
}
