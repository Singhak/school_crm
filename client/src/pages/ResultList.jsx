import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircleIcon,
  BarChartIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  FilterIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
  XCircleIcon,
} from '../components/Icons';
import { getExams, getResult, publishResult } from '../services/examService';
import { MESSAGES } from '../constants/messages';

const CLASS_OPTIONS = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
];

const SELECT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export default function ResultList({
  onSelectStudent,
  onGoToMarksEntry,
  onGoToResultNotify,
}) {
  const [exams, setExams] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedExamId, setSelectedExamId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [results, setResults] = useState([]);
  const [stats, setStats] = useState({
    totalStudents: 0,
    passCount: 0,
    failCount: 0,
    avgPercentage: 0,
  });

  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingResults, setLoadingResults] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishMessage, setPublishMessage] = useState('');
  const [publishError, setPublishError] = useState('');

  const loadExams = useCallback(async () => {
    setLoadingExams(true);
    setFetchError('');
    try {
      const res = await getExams();
      const list = Array.isArray(res.data) ? res.data : [];
      setExams(list);
      if (list.length > 0 && !selectedExamId) {
        setSelectedExamId(list[0]._id);
        setSelectedClass(list[0].className || '');
      }
    } catch (err) {
      setFetchError(err.message || MESSAGES.SERVER_UNREACHABLE);
    } finally {
      setLoadingExams(false);
    }
  }, [selectedExamId]);

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const filteredExams = useMemo(() => {
    if (!selectedClass) return exams;
    return exams.filter((ex) => ex.className === selectedClass);
  }, [exams, selectedClass]);

  const selectedExam = useMemo(
    () => exams.find((ex) => ex._id === selectedExamId) || null,
    [exams, selectedExamId]
  );
  const isPublished = selectedExam?.status === 'Published';

  async function handleConfirmPublish() {
    if (!selectedExamId) return;
    setPublishing(true);
    setPublishError('');
    setPublishMessage('');
    try {
      const res = await publishResult(selectedExamId);
      const updatedExam = res.data;
      setExams((prev) =>
        prev.map((ex) =>
          ex._id === selectedExamId
            ? { ...ex, status: (updatedExam && updatedExam.status) || 'Published' }
            : ex
        )
      );
      setPublishMessage('Result published successfully.');
      setShowPublishConfirm(false);
    } catch (err) {
      setPublishError(err.message || MESSAGES.UPDATE_FAILED);
      setShowPublishConfirm(false);
    } finally {
      setPublishing(false);
    }
  }

  const loadResults = useCallback(async () => {
    if (!selectedExamId) {
      setResults([]);
      setStats({ totalStudents: 0, passCount: 0, failCount: 0, avgPercentage: 0 });
      return;
    }

    setLoadingResults(true);
    setFetchError('');
    try {
      const res = await getResult(selectedExamId);
      const data = res.data || {};
      setResults(Array.isArray(data.results) ? data.results : []);
      setStats(
        data.stats || {
          totalStudents: 0,
          passCount: 0,
          failCount: 0,
          avgPercentage: 0,
        }
      );
    } catch (err) {
      setFetchError(err.message || MESSAGES.SERVER_UNREACHABLE);
      setResults([]);
      setStats({ totalStudents: 0, passCount: 0, failCount: 0, avgPercentage: 0 });
    } finally {
      setLoadingResults(false);
    }
  }, [selectedExamId]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  function handleClassChange(nextClass) {
    setSelectedClass(nextClass);
    const matching = nextClass
      ? exams.filter((ex) => ex.className === nextClass)
      : exams;
    setSelectedExamId(matching.length > 0 ? matching[0]._id : '');
  }

  const visibleResults = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return results;
    return results.filter(
      (row) =>
        String(row.studentName || '').toLowerCase().includes(query) ||
        String(row.admissionNo || '').toLowerCase().includes(query) ||
        String(row.rollNo || '').toLowerCase().includes(query)
    );
  }, [results, searchTerm]);

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards - V2 Premium */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Students</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1 leading-tight">
              {stats.totalStudents}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <UsersIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Pass</p>
            <p className="text-[28px] font-bold text-green-600 mt-1 leading-tight">
              {stats.passCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
            <CheckCircleIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Fail</p>
            <p className="text-[28px] font-bold text-red-600 mt-1 leading-tight">
              {stats.failCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <XCircleIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Avg %</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1 leading-tight">
              {stats.avgPercentage}%
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <BarChartIcon className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Filter Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="result-class-select" className={LABEL_CLASS}>
              Class
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="result-class-select"
                value={selectedClass}
                onChange={(e) => handleClassChange(e.target.value)}
                className={SELECT_CLASS}
                disabled={loadingExams}
              >
                <option value="">All Classes</option>
                {CLASS_OPTIONS.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="result-exam-select" className={LABEL_CLASS}>
              Exam
            </label>
            <div className="relative">
              <ClipboardListIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="result-exam-select"
                value={selectedExamId}
                onChange={(e) => {
                  setSelectedExamId(e.target.value);
                  setPublishError('');
                  setPublishMessage('');
                }}
                className={SELECT_CLASS}
                disabled={loadingExams || filteredExams.length === 0}
              >
                {filteredExams.length === 0 ? (
                  <option value="">No exams found</option>
                ) : (
                  filteredExams.map((ex) => (
                    <option key={ex._id} value={ex._id}>
                      {ex.name} ({ex.className}) — {ex.status || 'Draft'}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="result-student-search" className={LABEL_CLASS}>
              Search Student
            </label>
            <div className="relative">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="result-student-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by student name or roll no..."
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </div>

        {/* Exam Publish Bar */}
        {selectedExam ? (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-sm font-semibold text-slate-800">
                {selectedExam.name} ({selectedExam.className})
              </span>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                  isPublished
                    ? 'bg-green-100 text-green-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {isPublished ? 'Published' : 'Draft'}
              </span>
              {publishMessage ? (
                <span className="text-xs font-semibold text-green-600">{publishMessage}</span>
              ) : null}
              {publishError ? (
                <span className="text-xs font-semibold text-red-600">{publishError}</span>
              ) : null}
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {isPublished && typeof onGoToResultNotify === 'function' ? (
                <button
                  type="button"
                  onClick={() => onGoToResultNotify(selectedExamId)}
                  className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                >
                  Notify Parents
                </button>
              ) : null}
              <button
                type="button"
                disabled={isPublished || publishing}
                onClick={() => {
                  setPublishError('');
                  setShowPublishConfirm(true);
                }}
                className={`h-[44px] px-5 rounded-[10px] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                  isPublished
                    ? 'bg-green-600 text-white opacity-60 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700 text-white cursor-pointer'
                }`}
              >
                <CheckCircleIcon className="w-4 h-4" />
                <span>{isPublished ? 'Published' : 'Publish Result'}</span>
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {/* Publish Confirmation Modal */}
      {showPublishConfirm ? (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-confirm-title"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-md w-full p-6 space-y-4">
            <h3 id="publish-confirm-title" className="text-lg font-bold text-slate-900">
              Result Publish Confirm
            </h3>
            <p className="text-sm text-slate-700">
              Are you sure you want to publish the result? Marks entry will be locked after publishing.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowPublishConfirm(false)}
                disabled={publishing}
                className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPublish}
                disabled={publishing}
                className="h-[44px] px-5 rounded-[10px] bg-green-600 hover:bg-green-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {publishing ? 'Publishing...' : 'Yes, Publish'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Error State */}
      {fetchError ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
              <AlertCircleIcon className="w-5 h-5 text-red-600" />
              <span>{fetchError}</span>
            </div>
            <p className="text-xs text-red-600 mt-1">{MESSAGES.SERVER_UNREACHABLE}</p>
          </div>
          <button
            type="button"
            onClick={() => (exams.length === 0 ? loadExams() : loadResults())}
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      {/* Result List / Table */}
      {!fetchError && (loadingExams || loadingResults) ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
          <p className="text-sm font-medium text-slate-600">Calculating results...</p>
        </div>
      ) : !fetchError && visibleResults.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
            <ClipboardListIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">No Marks Entered Yet</h3>
            <p className="text-sm text-slate-500 mt-1">
              {searchTerm.trim()
                ? 'No student results match your search.'
                : 'Results and ranks will appear here once marks are entered for this exam.'}
            </p>
          </div>
          {typeof onGoToMarksEntry === 'function' ? (
            <button
              type="button"
              onClick={onGoToMarksEntry}
              className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              Marks Entry par Jao
            </button>
          ) : null}
        </div>
      ) : !fetchError ? (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-700 uppercase">
                    Rank
                  </th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-700 uppercase">
                    Student Name
                  </th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-700 uppercase text-right">
                    Total
                  </th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-700 uppercase text-right">
                    %
                  </th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-700 uppercase text-center">
                    Grade
                  </th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-700 uppercase text-center">
                    Result
                  </th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-700 uppercase text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleResults.map((row) => {
                  const isFail = row.result === 'Fail';
                  return (
                    <tr
                      key={row.studentId}
                      onClick={() =>
                        typeof onSelectStudent === 'function' &&
                        onSelectStudent({ examId: selectedExamId, studentId: row.studentId })
                      }
                      className={`border-b border-slate-100 cursor-pointer transition-colors ${
                        isFail
                          ? 'bg-red-50 hover:bg-red-100/80 text-red-900'
                          : 'bg-white hover:bg-slate-50 text-slate-900'
                      }`}
                    >
                      <td className="py-3.5 px-4 text-sm font-bold">
                        <span
                          className={`inline-flex items-center justify-center min-w-[32px] h-7 px-2 rounded-full text-xs font-bold ${
                            row.rank === 1 && !isFail
                              ? 'bg-amber-100 text-amber-800'
                              : isFail
                                ? 'bg-red-100 text-red-800'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          #{row.rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-sm font-semibold">{row.studentName}</p>
                        <p className={`text-xs ${isFail ? 'text-red-700' : 'text-slate-500'}`}>
                          {row.admissionNo || '—'}
                          {row.rollNo ? ` • Roll #${row.rollNo}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-sm font-semibold text-right">
                        {row.totalObtained} / {row.totalMarks}
                      </td>
                      <td className="py-3.5 px-4 text-sm font-bold text-right">
                        {row.percentage}%
                      </td>
                      <td className="py-3.5 px-4 text-sm font-semibold text-center">
                        {row.grade}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                            isFail
                              ? 'bg-red-100 text-red-800'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {row.result}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (typeof onSelectStudent === 'function') {
                              onSelectStudent({
                                examId: selectedExamId,
                                studentId: row.studentId,
                              });
                            }
                          }}
                          className="h-[36px] px-3.5 rounded-[8px] bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Report Card
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
