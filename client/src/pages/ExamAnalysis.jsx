import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircleIcon,
  BarChartIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
  XCircleIcon,
} from '../components/Icons';
import { getAnalysis, getExams } from '../services/examService';

const SELECT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

const GRADE_BADGE_MAP = {
  'A+': 'bg-green-100 text-green-800',
  A: 'bg-green-100 text-green-800',
  'B+': 'bg-blue-100 text-blue-800',
  B: 'bg-blue-100 text-blue-800',
  C: 'bg-amber-100 text-amber-800',
  D: 'bg-amber-100 text-amber-800',
  Fail: 'bg-red-100 text-red-800',
};

export default function ExamAnalysis() {
  const [exams, setExams] = useState([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [examsError, setExamsError] = useState('');

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedExamId, setSelectedExamId] = useState('');

  const [analysis, setAnalysis] = useState(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  const loadExamsList = useCallback(async () => {
    setLoadingExams(true);
    setExamsError('');
    try {
      const res = await getExams();
      const list = Array.isArray(res.data) ? res.data : [];
      setExams(list);
      if (list.length > 0 && !selectedExamId) {
        setSelectedExamId(list[0]._id || list[0].id);
      }
    } catch (err) {
      setExamsError(
        err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo'
      );
      setExams([]);
    } finally {
      setLoadingExams(false);
    }
  }, [selectedExamId]);

  useEffect(() => {
    loadExamsList();
  }, [loadExamsList]);

  const classOptions = useMemo(() => {
    const set = new Set();
    exams.forEach((ex) => {
      if (ex && ex.className) set.add(ex.className);
    });
    return Array.from(set).sort();
  }, [exams]);

  const filteredExams = useMemo(() => {
    if (!selectedClass) return exams;
    return exams.filter((ex) => ex.className === selectedClass);
  }, [exams, selectedClass]);

  useEffect(() => {
    if (filteredExams.length === 0) {
      setSelectedExamId('');
      setAnalysis(null);
      return;
    }
    const stillExists = filteredExams.some((ex) => (ex._id || ex.id) === selectedExamId);
    if (!stillExists) {
      setSelectedExamId(filteredExams[0]._id || filteredExams[0].id);
    }
  }, [filteredExams, selectedExamId]);

  const loadAnalysis = useCallback(async (examId) => {
    if (!examId) {
      setAnalysis(null);
      return;
    }
    setLoadingAnalysis(true);
    setAnalysisError('');
    try {
      const res = await getAnalysis(examId);
      setAnalysis(res.data || null);
    } catch (err) {
      setAnalysisError(
        err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo'
      );
      setAnalysis(null);
    } finally {
      setLoadingAnalysis(false);
    }
  }, []);

  useEffect(() => {
    if (selectedExamId) {
      loadAnalysis(selectedExamId);
    }
  }, [selectedExamId, loadAnalysis]);

  const summary = (analysis && analysis.summary) || {
    totalStudents: 0,
    classAvgPercentage: 0,
    passCount: 0,
    failCount: 0,
    subjectCount: 0,
  };
  const subjectAnalysis = (analysis && analysis.subjectAnalysis) || [];
  const topStudents = (analysis && analysis.topStudents) || [];

  const overallSubjectAvgPct = useMemo(() => {
    if (subjectAnalysis.length === 0) return 0;
    const total = subjectAnalysis.reduce((acc, s) => acc + Number(s.avgPercentage || 0), 0);
    return Math.round((total / subjectAnalysis.length) * 100) / 100;
  }, [subjectAnalysis]);

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between"
          data-testid="stat-class-avg"
        >
          <div>
            <p className="text-[13px] font-medium text-slate-500">Class Avg %</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1">
              {summary.classAvgPercentage}%
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
            <BarChartIcon className="w-5 h-5 text-blue-700" />
          </div>
        </div>

        <div
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between"
          data-testid="stat-subject-avg"
        >
          <div>
            <p className="text-[13px] font-medium text-slate-500">Subject-wise Avg</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1">{overallSubjectAvgPct}%</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
            <ClipboardListIcon className="w-5 h-5 text-blue-700" />
          </div>
        </div>

        <div
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between"
          data-testid="stat-top-students"
        >
          <div>
            <p className="text-[13px] font-medium text-slate-500">Top 5 Students</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1">{topStudents.length}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
            <UsersIcon className="w-5 h-5 text-amber-500" />
          </div>
        </div>

        <div
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between"
          data-testid="stat-fail-count"
        >
          <div>
            <p className="text-[13px] font-medium text-slate-500">Fail Count</p>
            <p className="text-[28px] font-bold text-red-600 mt-1">{summary.failCount}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
            <XCircleIcon className="w-5 h-5 text-red-600" />
          </div>
        </div>
      </div>

      {/* Filter Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="analysis-class-filter" className={LABEL_CLASS}>
              Class Filter
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="analysis-class-filter"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className={SELECT_CLASS}
                disabled={loadingExams}
              >
                <option value="">All Classes</option>
                {classOptions.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="analysis-exam-select" className={LABEL_CLASS}>
              Exam Select <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="analysis-exam-select"
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className={SELECT_CLASS}
                disabled={loadingExams || filteredExams.length === 0}
              >
                {filteredExams.length === 0 ? (
                  <option value="">Koi Exam nahi mila</option>
                ) : (
                  filteredExams.map((ex) => {
                    const id = ex._id || ex.id;
                    return (
                      <option key={id} value={id}>
                        {ex.name} ({ex.className} - {ex.academicYear})
                      </option>
                    );
                  })
                )}
              </select>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => selectedExamId && loadAnalysis(selectedExamId)}
              disabled={loadingAnalysis || !selectedExamId}
              className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <RefreshIcon className="w-4 h-4" />
              Refresh Analysis
            </button>
          </div>
        </div>
      </div>

      {/* Error State */}
      {(examsError || analysisError) && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-800">
                {examsError || analysisError}
              </p>
              <p className="text-xs text-red-600 mt-0.5">Server chal raha hai? Check karo</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (examsError) loadExamsList();
              else if (selectedExamId) loadAnalysis(selectedExamId);
            }}
            className="h-[44px] px-4 rounded-[10px] bg-red-600 hover:bg-red-700 text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            Retry
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loadingExams && !loadingAnalysis && !examsError && !analysisError && !selectedExamId && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-3">
            <BarChartIcon className="w-6 h-6 text-blue-700" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">Koi Exam select nahi hai</h3>
          <p className="text-sm text-slate-500 mt-1">
            Analysis dekhne ke liye upar se Exam aur Class select karo
          </p>
          <button
            type="button"
            onClick={loadExamsList}
            className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            Exams Load Karo
          </button>
        </div>
      )}

      {/* Analysis Content */}
      {analysis && !loadingAnalysis && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Subject-wise Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Subject-wise Analysis</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Har subject ka Average Marks, Pass % aur Fail Count
                </p>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                {subjectAnalysis.length} Subjects
              </span>
            </div>

            {subjectAnalysis.length === 0 ? (
              <div className="p-8 text-center">
                <ClipboardListIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">Is Exam me Marks nahi hain</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-700">Subject</th>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-700">Avg Marks</th>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-700">Pass %</th>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-700">Fail Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjectAnalysis.map((row) => (
                      <tr
                        key={row.subject}
                        className="bg-white border-b border-slate-100 hover:bg-slate-50 transition-colors"
                      >
                        <td className="px-4 py-3.5 text-sm font-medium text-slate-900">
                          {row.subject}
                          <span className="block text-xs text-slate-500">
                            Max: {row.totalMarks}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-sm font-semibold text-slate-900">
                          {row.avgMarks} / {row.totalMarks}
                        </td>
                        <td className="px-4 py-3.5 text-sm">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                            {row.passPercentage}%
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-sm">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              row.failCount > 0
                                ? 'bg-red-100 text-red-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {row.failCount}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Top 5 Students Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Top 5 Students</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Percentage ke hisab se Top 5 ranking
                </p>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                Top {topStudents.length}
              </span>
            </div>

            {topStudents.length === 0 ? (
              <div className="p-8 text-center">
                <UsersIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">Koi Student Result nahi mila</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-700">Rank</th>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-700">Naam</th>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-700">Total</th>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-700">%</th>
                      <th className="px-4 py-3 text-sm font-semibold text-slate-700">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topStudents.map((stu, idx) => {
                      const badgeCls = GRADE_BADGE_MAP[stu.grade] || 'bg-slate-100 text-slate-700';
                      return (
                        <tr
                          key={stu.studentId || idx}
                          className="bg-white border-b border-slate-100 hover:bg-slate-50 transition-colors"
                          data-testid="top-student-row"
                        >
                          <td className="px-4 py-3.5 text-sm font-bold text-blue-700">
                            #{stu.rank || idx + 1}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-slate-900">
                            <div>{stu.studentName}</div>
                            {stu.admissionNo ? (
                              <div className="text-xs text-slate-500">{stu.admissionNo}</div>
                            ) : null}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-700">
                            {stu.totalObtained} / {stu.totalMarks}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-semibold text-slate-900">
                            {stu.percentage}%
                          </td>
                          <td className="px-4 py-3.5 text-sm">
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${badgeCls}`}
                            >
                              {stu.grade}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {loadingAnalysis && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-sm text-slate-500">
          Analysis load ho raha hai...
        </div>
      )}
    </div>
  );
}
