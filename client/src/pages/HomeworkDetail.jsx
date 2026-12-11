import React, { useCallback, useEffect, useMemo, useState } from 'react';
import StatsCard from '../components/StatsCard';
import HomeworkSubmissionCard from '../components/HomeworkSubmissionCard';
import Pagination from '../components/Pagination';
import { MESSAGES } from '../constants/messages';
import {
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  UsersIcon,
} from '../components/Icons';
import {
  checkSubmission,
  getHomeworkById,
  getSubmissions,
  submitHomework,
  updateSubmission,
} from '../services/dashboardService';

function formatDate(dateValue) {
  if (!dateValue) return '-';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function normalizeLinkHref(link) {
  const trimmed = String(link || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function HomeworkDetail({ homeworkId, onBack }) {
  const [homework, setHomework] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState({
    totalSubmissions: 0,
    submittedCount: 0,
    checkedCount: 0,
    pendingCount: 0,
  });
  const [students, setStudents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [filterStudentId, setFilterStudentId] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  // Submit Form State
  const [studentId, setStudentId] = useState('');
  const [submitText, setSubmitText] = useState('');
  const [submitLink, setSubmitLink] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');

  // Action State (Check / Edit Attempt)
  const [checkingId, setCheckingId] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const loadAll = useCallback(
    async (selectedFilterId = filterStudentId, pageArg = page, limitArg = limit) => {
      if (!homeworkId) return;
      setLoading(true);
      setLoadError('');
      try {
        const [hwRes, subRes] = await Promise.all([
          getHomeworkById(homeworkId),
          getSubmissions(homeworkId, { studentId: selectedFilterId, page: pageArg, limit: limitArg }),
        ]);

        setHomework(hwRes.data || null);
        setSubmissions(Array.isArray(subRes.data) ? subRes.data : []);
        if (subRes && subRes.pagination) {
          setPagination(subRes.pagination);
        }
        if (subRes.stats) {
          setStats({
            totalSubmissions: subRes.stats.totalSubmissions || 0,
            submittedCount: subRes.stats.submittedCount || 0,
            checkedCount: subRes.stats.checkedCount || 0,
            pendingCount: subRes.stats.pendingCount || 0,
          });
        }

        setStudents(Array.isArray(subRes.students) ? subRes.students : []);
      } catch (err) {
        setLoadError(err.message || MESSAGES.SERVER_UNREACHABLE);
        setPagination({ total: 0, totalPages: 0 });
      } finally {
        setLoading(false);
      }
    },
    [homeworkId, filterStudentId, page, limit]
  );

  useEffect(() => {
    setPage(1);
  }, [filterStudentId]);

  useEffect(() => {
    loadAll(filterStudentId, page, limit);
  }, [loadAll, filterStudentId, page, limit]);

  const selectableStudents = useMemo(() => {
    if (!homework || !homework.className || homework.className.toLowerCase() === 'all') {
      return students;
    }
    const matched = students.filter(
      (s) =>
        String(s.class_name || '').trim().toLowerCase() ===
        String(homework.className || '').trim().toLowerCase()
    );
    return matched.length > 0 ? matched : students;
  }, [students, homework]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');
    setActionError('');
    setActionSuccess('');

    if (!studentId) {
      setSubmitError(MESSAGES.SELECT_STUDENT_FIRST);
      return;
    }
    if (!submitText.trim()) {
      setSubmitError('Submission text is required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitHomework(homeworkId, {
        studentId,
        submitText: submitText.trim(),
        submitLink: submitLink.trim(),
      });
      setSubmitSuccess(res.message || 'Homework submitted successfully.');
      setSubmitText('');
      setSubmitLink('');
      await loadAll(filterStudentId);
    } catch (err) {
      setSubmitError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheckSubmission(submissionId, payload) {
    setCheckingId(submissionId);
    setActionError('');
    setActionSuccess('');
    try {
      const res = await checkSubmission(submissionId, payload);
      setActionSuccess(res.message || 'Homework checked successfully.');
      await loadAll(filterStudentId);
      return true;
    } catch (err) {
      setActionError(err.message || MESSAGES.UPDATE_FAILED);
      return false;
    } finally {
      setCheckingId('');
    }
  }

  async function handleAttemptEdit(submission) {
    setActionError('');
    setActionSuccess('');
    try {
      await updateSubmission(submission._id, { submitText: submission.submitText });
    } catch (err) {
      setActionError(err.message || MESSAGES.HOMEWORK_EDIT_AFTER_SUBMIT);
    }
  }

  if (loading && !homework) {
    return (
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-sm text-slate-500">
          Loading homework details...
        </div>
      </div>
    );
  }

  if (loadError && !homework) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-red-700">{loadError}</p>
        <p className="text-xs text-red-600">{MESSAGES.SERVER_UNREACHABLE}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => loadAll(filterStudentId)}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            Retry
          </button>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="h-[44px] px-5 rounded-[10px] border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Back
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const isOverdue =
    homework &&
    homework.status !== 'Inactive' &&
    (Boolean(homework.isOverdue) || homework.displayStatus === 'Overdue');

  return (
    <div className="space-y-6">
      {/* Back Bar */}
      <div className="flex items-center justify-between gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
          >
            ← Back to Homework List
          </button>
        ) : null}
      </div>

      {/* 4 Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatsCard
          label="Total Submissions"
          value={stats.totalSubmissions}
          Icon={ClipboardListIcon}
          accent="blue"
          loading={loading}
        />
        <StatsCard
          label="Submitted"
          value={stats.submittedCount}
          Icon={CalendarIcon}
          accent="amber"
          loading={loading}
        />
        <StatsCard
          label="Checked"
          value={stats.checkedCount}
          Icon={CheckCircleIcon}
          accent="blue"
          loading={loading}
        />
        <StatsCard
          label="Pending"
          value={stats.pendingCount}
          Icon={UsersIcon}
          accent="amber"
          loading={loading}
        />
      </div>

      {/* Homework Info Card */}
      {homework ? (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-3 py-1 text-xs font-semibold">
              {homework.subject}
            </span>
            {homework.status === 'Inactive' ? (
              <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-semibold">
                Inactive
              </span>
            ) : isOverdue ? (
              <span className="inline-flex items-center rounded-full bg-red-100 text-red-700 px-3 py-1 text-xs font-semibold">
                Overdue
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-semibold">
                Pending
              </span>
            )}
          </div>

          <h2 className="text-xl font-bold text-slate-900">{homework.title}</h2>
          <p className="text-sm text-slate-700 mt-2 whitespace-pre-line">{homework.description}</p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-4 text-xs text-slate-500">
            <span>
              Class: <strong className="text-slate-700">{homework.className}</strong>
            </span>
            <span className={isOverdue ? 'text-red-600 font-semibold' : ''}>
              Due Date:{' '}
              <strong className={isOverdue ? 'text-red-600' : 'text-slate-700'}>
                {formatDate(homework.dueDate)}
              </strong>
            </span>
            <span>
              Assigned By:{' '}
              <strong className="text-slate-700">{homework.assignedBy || 'Teacher'}</strong>
            </span>
            {homework.attachmentLink ? (
              <a
                href={normalizeLinkHref(homework.attachmentLink)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 font-semibold hover:underline"
              >
                Open Attachment Link
              </a>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Submit Homework Form */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Submit Homework</h3>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Homework</label>
            <input
              type="text"
              readOnly
              value={homework ? `${homework.subject} - ${homework.title}` : ''}
              className="w-full h-[44px] px-3.5 rounded-[10px] border border-slate-200 bg-slate-50 text-sm text-slate-700"
            />
          </div>

          <div>
            <label htmlFor="hw-student-select" className="block text-sm font-medium text-slate-700 mb-1.5">
              Student Select <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <UsersIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="hw-student-select"
                value={studentId}
                onChange={(e) => {
                  setStudentId(e.target.value);
                  setSubmitError('');
                  setSubmitSuccess('');
                }}
                className="w-full h-[44px] pl-10 pr-3 rounded-[10px] border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              >
                <option value="">-- Select Student --</option>
                {selectableStudents.map((stu) => (
                  <option key={stu._id} value={stu._id}>
                    {stu.student_name} ({stu.class_name} {stu.section})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="hw-submit-text" className="block text-sm font-medium text-slate-700 mb-1.5">
              Submit Text <span className="text-red-600">*</span>
            </label>
            <textarea
              id="hw-submit-text"
              rows={3}
              value={submitText}
              onChange={(e) => {
                setSubmitText(e.target.value);
                setSubmitError('');
              }}
              placeholder="Enter homework answer or note..."
              className="w-full p-3.5 rounded-[10px] border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="hw-submit-link" className="block text-sm font-medium text-slate-700 mb-1.5">
              Submit Link (Optional)
            </label>
            <div className="relative">
              <ClipboardListIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="hw-submit-link"
                type="text"
                value={submitLink}
                onChange={(e) => setSubmitLink(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full h-[44px] pl-10 pr-3.5 rounded-[10px] border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </div>
          </div>

          {submitError ? (
            <div className="md:col-span-2 rounded-[10px] bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600">
              {submitError}
            </div>
          ) : null}

          {submitSuccess ? (
            <div className="md:col-span-2 rounded-[10px] bg-green-50 border border-green-200 px-4 py-2.5 text-sm font-medium text-green-600">
              {submitSuccess}
            </div>
          ) : null}

          <div className="md:col-span-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="h-[44px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 w-full md:w-auto"
            >
              {submitting ? 'Submitting...' : 'Submit Homework'}
            </button>
          </div>
        </form>
      </section>

      {/* Submissions List Section */}
      <section className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Submissions ({submissions.length})
            </h3>
            <p className="text-xs text-slate-500">
              Teachers can review homework and add remarks and marks here.
            </p>
          </div>

          <div className="w-full sm:w-64">
            <select
              aria-label="Filter by Student"
              value={filterStudentId}
              onChange={(e) => setFilterStudentId(e.target.value)}
              className="w-full h-[44px] px-3 rounded-[10px] border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
            >
              <option value="">All Students</option>
              {selectableStudents.map((stu) => (
                <option key={stu._id} value={stu._id}>
                  {stu.student_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {actionError ? (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-600">
            {actionError}
          </div>
        ) : null}

        {actionSuccess ? (
          <div className="rounded-2xl bg-green-50 border border-green-200 px-4 py-3 text-sm font-medium text-green-600">
            {actionSuccess}
          </div>
        ) : null}

        {submissions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
              <ClipboardListIcon className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-900">No Submissions Found</h4>
            <p className="text-sm text-slate-500">
              Submit your first homework using the form above.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {submissions.map((sub) => (
              <HomeworkSubmissionCard
                key={sub._id}
                submission={sub}
                onCheckSubmission={handleCheckSubmission}
                onAttemptEdit={handleAttemptEdit}
                checkingId={checkingId}
              />
            ))}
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
              itemLabel="submissions"
            />
          </div>
        )}
      </section>
    </div>
  );
}
