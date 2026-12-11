import React, { useCallback, useEffect, useMemo, useState } from 'react';
import LedgerRow from '../components/LedgerRow';
import Pagination from '../components/Pagination';
import {
  AlertCircleIcon,
  BarChartIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
} from '../components/Icons';
import {
  createMarksCorrection,
  getExams,
  getMarks,
  getMarksLedger,
} from '../services/examService';
import { getStudents } from '../services/studentService';
import { MESSAGES } from '../constants/messages';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const INPUT_WITH_ICON_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export default function MarksLedger() {
  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);
  const [studentSearch, setStudentSearch] = useState('');

  const [filterExamId, setFilterExamId] = useState('');
  const [filterStudentId, setFilterStudentId] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  const [ledgerData, setLedgerData] = useState({
    entries: [],
    summary: { totalEntries: 0, originalCount: 0, correctionCount: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Correction Form State
  const [corrExamId, setCorrExamId] = useState('');
  const [corrStudentId, setCorrStudentId] = useState('');
  const [corrSubject, setCorrSubject] = useState('');
  const [examStudentMarks, setExamStudentMarks] = useState([]);
  const [newMarks, setNewMarks] = useState('');
  const [reason, setReason] = useState('');

  const [marksError, setMarksError] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadInitialOptions = useCallback(async () => {
    try {
      const [examsRes, studentsRes] = await Promise.all([
        getExams(),
        getStudents(),
      ]);
      const examList = Array.isArray(examsRes.data) ? examsRes.data : [];
      const studentList = Array.isArray(studentsRes.data) ? studentsRes.data : [];
      setExams(examList);
      setStudents(studentList);
      if (examList.length > 0) {
        const firstExamId = examList[0]._id || examList[0].id;
        setFilterExamId((prev) => prev || firstExamId);
        setCorrExamId((prev) => prev || firstExamId);
      }
      if (studentList.length > 0) {
        const firstStudentId = studentList[0]._id || studentList[0].id;
        setFilterStudentId((prev) => prev || firstStudentId);
        setCorrStudentId((prev) => prev || firstStudentId);
      }
    } catch (err) {
      setLoadError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
    }
  }, []);

  useEffect(() => {
    loadInitialOptions();
  }, [loadInitialOptions]);

  useEffect(() => {
    setPage(1);
  }, [filterStudentId, filterExamId]);

  const loadLedger = useCallback(async (studentId, examId, pageArg = page, limitArg = limit) => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await getMarksLedger({ studentId, examId, page: pageArg, limit: limitArg });
      const data = res.data || {};
      setLedgerData({
        entries: Array.isArray(data.entries) ? data.entries : [],
        summary: data.summary || { totalEntries: 0, originalCount: 0, correctionCount: 0 },
      });
      const pg = (res && res.pagination) || data.pagination;
      setPagination(pg || { total: 0, totalPages: 0 });
    } catch (err) {
      setLoadError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
      setLedgerData({
        entries: [],
        summary: { totalEntries: 0, originalCount: 0, correctionCount: 0 },
      });
      setPagination({ total: 0, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    loadLedger(filterStudentId, filterExamId, page, limit);
  }, [filterStudentId, filterExamId, page, limit, loadLedger]);

  // Load marks for selected Exam + Student in Correction Form
  const loadCorrectionMarks = useCallback(async (examId, studentId) => {
    if (!examId || !studentId) {
      setExamStudentMarks([]);
      setCorrSubject('');
      return;
    }
    try {
      const res = await getMarks(examId, studentId);
      const list = Array.isArray(res.data) ? res.data : [];
      setExamStudentMarks(list);
      if (list.length > 0) {
        setCorrSubject((prev) => {
          const exists = list.some((m) => m.subject === prev);
          return exists ? prev : list[0].subject;
        });
      } else {
        setCorrSubject('');
      }
    } catch {
      setExamStudentMarks([]);
      setCorrSubject('');
    }
  }, []);

  useEffect(() => {
    loadCorrectionMarks(corrExamId, corrStudentId);
  }, [corrExamId, corrStudentId, loadCorrectionMarks]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        String(s.student_name || '').toLowerCase().includes(q) ||
        String(s.admission_no || '').toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const selectedOriginalMark = useMemo(() => {
    if (!corrSubject) return null;
    return examStudentMarks.find((m) => m.subject === corrSubject) || null;
  }, [examStudentMarks, corrSubject]);

  const originalMarksDisplay = useMemo(() => {
    if (!selectedOriginalMark) return '';
    if (selectedOriginalMark.isAbsent || Number(selectedOriginalMark.marksObtained) === -1) {
      return 'Absent (0)';
    }
    return `${selectedOriginalMark.marksObtained} / ${selectedOriginalMark.totalMarks}`;
  }, [selectedOriginalMark]);

  function handleRowCorrect(entry) {
    setCorrExamId(String(entry.examId || ''));
    setCorrStudentId(String(entry.studentId || ''));
    setCorrSubject(String(entry.subject || ''));
    setNewMarks('');
    setReason('');
    setMarksError('');
    setReasonError('');
    setFormError('');
    setSuccessMsg('');
  }

  async function handleSubmitCorrection(e) {
    e.preventDefault();
    setMarksError('');
    setReasonError('');
    setFormError('');
    setSuccessMsg('');

    let hasError = false;
    const trimmedReason = reason.trim();

    if (!trimmedReason) {
      setReasonError('Reason required for correction');
      hasError = true;
    }

    if (!corrExamId || !corrStudentId || !corrSubject) {
      setFormError('Please select an exam, student, and subject.');
      hasError = true;
    }

    const totalMarks = selectedOriginalMark ? Number(selectedOriginalMark.totalMarks) : 100;
    const numericMarks = Number(newMarks);
    if (
      newMarks === '' ||
      !Number.isFinite(numericMarks) ||
      numericMarks < 0 ||
      numericMarks > totalMarks
    ) {
      setMarksError(`Marks must be between 0 and ${totalMarks}.`);
      hasError = true;
    }

    if (hasError) return;

    setSubmitting(true);
    try {
      const res = await createMarksCorrection({
        examId: corrExamId,
        studentId: corrStudentId,
        subject: corrSubject,
        newMarks: numericMarks,
        reason: trimmedReason,
      });

      const updatedResult = res && res.data ? res.data.updatedResult : null;
      const pctText = updatedResult ? ` | Updated %: ${updatedResult.percentage}% (${updatedResult.grade})` : '';
      setSuccessMsg(`Marks correction saved successfully.${pctText}`);
      setNewMarks('');
      setReason('');

      await Promise.all([
        loadLedger(filterStudentId, filterExamId),
        loadCorrectionMarks(corrExamId, corrStudentId),
      ]);
    } catch (err) {
      setFormError(
        err.message || MESSAGES.SERVER_UNREACHABLE
      );
    } finally {
      setSubmitting(false);
    }
  }

  const { entries, summary } = ledgerData;

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Ledger Entries</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1">{summary.totalEntries}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
            <ClipboardListIcon className="w-5 h-5 text-blue-700" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Original Entries</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1">{summary.originalCount}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
            <CheckCircleIcon className="w-5 h-5 text-blue-700" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Correction Entries</p>
            <p className="text-[28px] font-bold text-amber-600 mt-1">{summary.correctionCount}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
            <BarChartIcon className="w-5 h-5 text-amber-500" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Students</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1">{students.length}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
            <UsersIcon className="w-5 h-5 text-blue-700" />
          </div>
        </div>
      </div>

      {/* Correction Form Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Marks Correction Form</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Original marks are never deleted or edited — a new correction audit entry will always be created.
          </p>
        </div>

        <form onSubmit={handleSubmitCorrection} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="corr-exam-select" className={LABEL_CLASS}>
                Exam Select <span className="text-red-600">*</span>
              </label>
              <select
                id="corr-exam-select"
                value={corrExamId}
                onChange={(e) => setCorrExamId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Select Exam</option>
                {exams.map((ex) => {
                  const id = ex._id || ex.id;
                  return (
                    <option key={id} value={id}>
                      {ex.name} ({ex.className})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label htmlFor="corr-student-select" className={LABEL_CLASS}>
                Student Select <span className="text-red-600">*</span>
              </label>
              <select
                id="corr-student-select"
                value={corrStudentId}
                onChange={(e) => setCorrStudentId(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Select Student</option>
                {students.map((stu) => {
                  const id = stu._id || stu.id;
                  return (
                    <option key={id} value={id}>
                      {stu.student_name} ({stu.admission_no})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label htmlFor="corr-subject-select" className={LABEL_CLASS}>
                Subject Select <span className="text-red-600">*</span>
              </label>
              <select
                id="corr-subject-select"
                value={corrSubject}
                onChange={(e) => setCorrSubject(e.target.value)}
                className={INPUT_CLASS}
              >
                {examStudentMarks.length === 0 ? (
                  <option value="">Marks must be entered first</option>
                ) : (
                  examStudentMarks.map((m) => (
                    <option key={m.subject} value={m.subject}>
                      {m.subject} (Max: {m.totalMarks})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="corr-original-marks" className={LABEL_CLASS}>
                Original Marks (Auto)
              </label>
              <input
                id="corr-original-marks"
                type="text"
                readOnly
                value={originalMarksDisplay || 'No marks found'}
                className={`${INPUT_CLASS} bg-slate-50 text-slate-600 cursor-not-allowed`}
              />
            </div>

            <div>
              <label htmlFor="corr-new-marks" className={LABEL_CLASS}>
                New Marks <span className="text-red-600">*</span>
              </label>
              <input
                id="corr-new-marks"
                type="number"
                step="0.01"
                placeholder="e.g., 90"
                value={newMarks}
                onChange={(e) => {
                  setNewMarks(e.target.value);
                  setMarksError('');
                }}
                className={INPUT_CLASS}
              />
              {marksError && <p className="text-xs text-red-600 mt-1">{marksError}</p>}
            </div>

            <div>
              <label htmlFor="corr-reason" className={LABEL_CLASS}>
                Reason <span className="text-red-600">*</span>
              </label>
              <input
                id="corr-reason"
                type="text"
                placeholder="e.g., Incorrect entry / Rechecking"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setReasonError('');
                }}
                className={INPUT_CLASS}
              />
              {reasonError && (
                <p className="text-xs text-red-600 mt-1" data-testid="reason-error">
                  {reasonError}
                </p>
              )}
            </div>
          </div>

          {formError && (
            <div className="p-3 rounded-[10px] bg-red-50 border border-red-200 text-sm text-red-600">
              {formError}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-[10px] bg-green-50 border border-green-200 text-sm text-green-700 font-medium">
              {successMsg}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !selectedOriginalMark}
              className="w-full md:w-auto h-[44px] px-6 rounded-[10px] bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors"
              data-testid="submit-correction-btn"
            >
              {submitting ? 'Saving...' : 'Correction'}
            </button>
          </div>
        </form>
      </div>

      {/* Search Student + Exam Filter Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="ledger-student-search" className={LABEL_CLASS}>
              Search Student
            </label>
            <div className="relative">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="ledger-student-search"
                type="text"
                placeholder="Search by student name or admission no..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className={INPUT_WITH_ICON_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="ledger-student-filter" className={LABEL_CLASS}>
              Student Filter
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="ledger-student-filter"
                value={filterStudentId}
                onChange={(e) => setFilterStudentId(e.target.value)}
                className={INPUT_WITH_ICON_CLASS}
              >
                <option value="">All Students</option>
                {filteredStudents.map((stu) => {
                  const id = stu._id || stu.id;
                  return (
                    <option key={id} value={id}>
                      {stu.student_name} ({stu.admission_no})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ledger-exam-filter" className={LABEL_CLASS}>
              Exam Filter
            </label>
            <div className="relative">
              <ClipboardListIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="ledger-exam-filter"
                value={filterExamId}
                onChange={(e) => setFilterExamId(e.target.value)}
                className={INPUT_WITH_ICON_CLASS}
              >
                <option value="">All Exams</option>
                {exams.map((ex) => {
                  const id = ex._id || ex.id;
                  return (
                    <option key={id} value={id}>
                      {ex.name} ({ex.className})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Error State */}
      {loadError && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-800">{loadError}</p>
              <p className="text-xs text-red-600 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadLedger(filterStudentId, filterExamId)}
            className="h-[44px] px-4 rounded-[10px] bg-red-600 hover:bg-red-700 text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            Retry
          </button>
        </div>
      )}

      {/* Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Marks Audit Ledger</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete record of date-wise original and correction entries
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadLedger(filterStudentId, filterExamId)}
            className="h-[38px] px-3.5 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading ledger...</div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-3">
              <ClipboardListIcon className="w-6 h-6 text-blue-700" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">No Marks Entries Found</h3>
            <p className="text-sm text-slate-500 mt-1">
              Try changing the student or exam filter, or enter marks first.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterExamId('');
                setFilterStudentId('');
                setStudentSearch('');
              }}
              className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-sm font-semibold text-slate-700">Date</th>
                  <th className="px-4 py-3 text-sm font-semibold text-slate-700">Subject</th>
                  <th className="px-4 py-3 text-sm font-semibold text-slate-700">Original Marks</th>
                  <th className="px-4 py-3 text-sm font-semibold text-slate-700">New Marks</th>
                  <th className="px-4 py-3 text-sm font-semibold text-slate-700">Type</th>
                  <th className="px-4 py-3 text-sm font-semibold text-slate-700">Reason</th>
                  <th className="px-4 py-3 text-sm font-semibold text-slate-700">Corrected By</th>
                  <th className="px-4 py-3 text-sm font-semibold text-slate-700">Action</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <LedgerRow
                    key={entry._id}
                    variant="marks"
                    entry={entry}
                    onCorrect={handleRowCorrect}
                  />
                ))}
              </tbody>
            </table>
            <div className="p-4 border-t border-slate-100">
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
                itemLabel="entries"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
