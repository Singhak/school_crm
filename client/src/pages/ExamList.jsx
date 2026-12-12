import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ExamCard from '../components/ExamCard';
import Pagination from '../components/Pagination';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  LayersIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
} from '../components/Icons';
import { createExam, getExams, updateExam } from '../services/examService';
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

const YEAR_OPTIONS = ['2025-26', '2026-27', '2027-28'];

const STATUS_OPTIONS = ['Draft', 'Published'];

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function createInitialSubjects() {
  return [
    { subject: 'Maths', totalMarks: '100' },
    { subject: 'Hindi', totalMarks: '100' },
  ];
}

function toDateInputValue(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export default function ExamList() {
  const formNameInputRef = useRef(null);

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [section, setSection] = useState('');
  const [academicYear, setAcademicYear] = useState('2026-27');
  const [examDate, setExamDate] = useState('');
  const [status, setStatus] = useState('Draft');
  const [subjects, setSubjects] = useState(createInitialSubjects);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [exams, setExams] = useState([]);
  const [filterClass, setFilterClass] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');

  useEffect(() => {
    setPage(1);
  }, [filterClass, filterYear, searchQuery]);

  const loadExams = useCallback(async () => {
    setLoadingList(true);
    setListError('');
    try {
      const res = await getExams({
        className: filterClass,
        academicYear: filterYear,
        search: searchQuery,
        page,
        limit,
      });
      setExams(Array.isArray(res.data) ? res.data : []);
      if (res && res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      setListError(err.message || 'Exam list lane me error aaya');
      setExams([]);
      setPagination({ total: 0, totalPages: 0 });
    } finally {
      setLoadingList(false);
    }
  }, [filterClass, filterYear, searchQuery, page, limit]);

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const stats = useMemo(() => {
    const total = exams.length;
    const draft = exams.filter((e) => e.status !== 'Published').length;
    const published = exams.filter((e) => e.status === 'Published').length;
    const totalSubjects = exams.reduce(
      (sum, e) => sum + (Array.isArray(e.subjects) ? e.subjects.length : 0),
      0
    );
    return { total, draft, published, totalSubjects };
  }, [exams]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setClassName('');
    setSection('');
    setAcademicYear('2026-27');
    setExamDate('');
    setStatus('Draft');
    setSubjects(createInitialSubjects());
    setFieldErrors({});
    setFormError('');
  }

  function handleSubjectChange(index, field, value) {
    setSubjects((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  function handleAddSubject() {
    setSubjects((prev) => [...prev, { subject: '', totalMarks: '' }]);
  }

  function handleRemoveSubject(index) {
    if (subjects.length <= 1) return;
    setSubjects((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleEditExam(exam) {
    if (exam.status === 'Published') {
      setFormError('Cannot edit a published exam.');
      setSuccessMsg('');
      return;
    }

    setEditingId(exam._id || exam.id);
    setName(exam.name || '');
    const rawClass = String(exam.className || '').trim();
    const secMatch = rawClass.match(/^(.+?)-([A-Za-z0-9]+)$/);
    if (secMatch && CLASS_OPTIONS.includes(secMatch[1].trim())) {
      setClassName(secMatch[1].trim());
      setSection(secMatch[2].trim().toUpperCase());
    } else {
      setClassName(rawClass);
      setSection('');
    }
    setAcademicYear(exam.academicYear || '2026-27');
    setExamDate(toDateInputValue(exam.examDate));
    setStatus(exam.status || 'Draft');
    setSubjects(
      Array.isArray(exam.subjects) && exam.subjects.length > 0
        ? exam.subjects.map((s) => ({
            subject: s.subject || '',
            totalMarks:
              s.totalMarks !== undefined && s.totalMarks !== null ? String(s.totalMarks) : '',
          }))
        : createInitialSubjects()
    );
    setFieldErrors({});
    setFormError('');
    setSuccessMsg('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSaving) return;

    const nextErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Exam name is required.';
    }
    if (!className.trim()) {
      nextErrors.className = MESSAGES.ATTENDANCE_CLASS_REQUIRED;
    }
    if (!academicYear.trim()) {
      nextErrors.academicYear = 'Please select an academic year.';
    }

    const subjectErrors = {};
    const preparedSubjects = [];
    subjects.forEach((item, index) => {
      const errForIndex = {};
      const trimmedSubject = String(item.subject || '').trim();
      const rawMarks = item.totalMarks;
      const numericMarks = Number(rawMarks);

      if (!trimmedSubject) {
        errForIndex.subject = 'Subject name is required.';
      }
      if (
        rawMarks === '' ||
        rawMarks === null ||
        rawMarks === undefined ||
        !Number.isFinite(numericMarks) ||
        numericMarks <= 0
      ) {
        errForIndex.totalMarks = 'Total marks must be greater than 0.';
      }

      if (Object.keys(errForIndex).length > 0) {
        subjectErrors[index] = errForIndex;
      } else {
        preparedSubjects.push({
          subject: trimmedSubject,
          totalMarks: Math.round(numericMarks * 100) / 100,
        });
      }
    });

    if (Object.keys(subjectErrors).length > 0) {
      nextErrors.subjects = subjectErrors;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setFormError('');
    setSuccessMsg('');
    setIsSaving(true);

    const effectiveClassName = section
      ? `${className.trim()}-${section.trim()}`
      : className.trim();

    const payload = {
      name: name.trim(),
      className: effectiveClassName,
      academicYear: academicYear.trim(),
      examDate: examDate || null,
      subjects: preparedSubjects,
      status: editingId ? status : 'Draft',
    };

    try {
      if (editingId) {
        await updateExam(editingId, payload);
        setSuccessMsg('Exam updated successfully.');
      } else {
        await createExam(payload);
        setSuccessMsg('Exam saved successfully.');
      }
      resetForm();
      await loadExams();
    } catch (err) {
      setFormError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards - 4 Cards (11-design V2 Premium) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <span className="text-[13px] text-slate-500 block">Total Exams</span>
            <span className="text-[28px] font-bold text-slate-900 leading-tight mt-1 block">
              {stats.total}
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <ClipboardListIcon className="w-[18px] h-[18px]" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <span className="text-[13px] text-slate-500 block">Draft</span>
            <span className="text-[28px] font-bold text-slate-900 leading-tight mt-1 block">
              {stats.draft}
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
            <ClockIcon className="w-[18px] h-[18px]" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <span className="text-[13px] text-slate-500 block">Published</span>
            <span className="text-[28px] font-bold text-slate-900 leading-tight mt-1 block">
              {stats.published}
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-green-50 text-green-600 flex items-center justify-center">
            <CheckCircleIcon className="w-[18px] h-[18px]" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <span className="text-[13px] text-slate-500 block">Total Subjects</span>
            <span className="text-[28px] font-bold text-slate-900 leading-tight mt-1 block">
              {stats.totalSubjects}
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <LayersIcon className="w-[18px] h-[18px]" />
          </div>
        </div>
      </section>

      {/* Create / Edit Exam Form */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {editingId ? 'Edit Exam' : 'Create New Exam'}
            </h2>
            <p className="text-sm text-slate-500">
              Configure subjects and total marks for each class exam here.
            </p>
          </div>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="h-[44px] px-4 rounded-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
            >
              Cancel Edit
            </button>
          ) : null}
        </div>

        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-[10px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600 flex items-center gap-2"
          >
            <AlertCircleIcon className="w-[18px] h-[18px] shrink-0" />
            <span>{formError}</span>
          </div>
        ) : null}

        {successMsg ? (
          <div
            role="status"
            className="mb-4 rounded-[10px] border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-600 flex items-center gap-2"
          >
            <CheckCircleIcon className="w-[18px] h-[18px] shrink-0" />
            <span>{successMsg}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="exam-name" className={LABEL_CLASS}>
                Exam Name <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <ClipboardListIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={formNameInputRef}
                  id="exam-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Unit Test, Half Yearly"
                  className={`${INPUT_CLASS} pl-10`}
                />
              </div>
              {fieldErrors.name ? (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="exam-class" className={LABEL_CLASS}>
                  Class <span className="text-red-600">*</span>
                </label>
                <select
                  id="exam-class"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Select Class</option>
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
                {fieldErrors.className ? (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.className}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="exam-section" className={LABEL_CLASS}>
                  Section <span className="text-xs font-normal text-slate-400">(Optional)</span>
                </label>
                <select
                  id="exam-section"
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">No Section (All)</option>
                  {['A', 'B', 'C', 'D', 'E'].map((sec) => (
                    <option key={sec} value={sec}>
                      Section {sec}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="exam-year" className={LABEL_CLASS}>
                Academic Year <span className="text-red-600">*</span>
              </label>
              <select
                id="exam-year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className={INPUT_CLASS}
              >
                {YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              {fieldErrors.academicYear ? (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.academicYear}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="exam-date" className={LABEL_CLASS}>
                Exam Date
              </label>
              <div className="relative">
                <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="exam-date"
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className={`${INPUT_CLASS} pl-10`}
                />
              </div>
            </div>

            {editingId ? (
              <div>
                <label htmlFor="exam-status" className={LABEL_CLASS}>
                  Status
                </label>
                <select
                  id="exam-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={INPUT_CLASS}
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>

          {/* Subjects List */}
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">Subjects List</h3>
              <button
                type="button"
                onClick={handleAddSubject}
                className="h-[44px] px-4 rounded-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <PlusIcon className="w-[18px] h-[18px] text-slate-500" />
                <span>Add Subject</span>
              </button>
            </div>

            <div className="space-y-3">
              {subjects.map((item, idx) => {
                const subErr = fieldErrors.subjects && fieldErrors.subjects[idx];
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start bg-slate-50 p-3 rounded-[10px] border border-slate-200"
                  >
                    <div className="md:col-span-6">
                      <label htmlFor={`subject-name-${idx}`} className={LABEL_CLASS}>
                        Subject Name <span className="text-red-600">*</span>
                      </label>
                      <input
                        id={`subject-name-${idx}`}
                        type="text"
                        value={item.subject}
                        onChange={(e) => handleSubjectChange(idx, 'subject', e.target.value)}
                        placeholder="e.g., Maths, Hindi"
                        className={INPUT_CLASS}
                      />
                      {subErr && subErr.subject ? (
                        <p className="mt-1 text-xs text-red-600">{subErr.subject}</p>
                      ) : null}
                    </div>

                    <div className="md:col-span-4">
                      <label htmlFor={`subject-marks-${idx}`} className={LABEL_CLASS}>
                        Total Marks <span className="text-red-600">*</span>
                      </label>
                      <input
                        id={`subject-marks-${idx}`}
                        type="number"
                        value={item.totalMarks}
                        onChange={(e) => handleSubjectChange(idx, 'totalMarks', e.target.value)}
                        placeholder="100"
                        className={INPUT_CLASS}
                      />
                      {subErr && subErr.totalMarks ? (
                        <p className="mt-1 text-xs text-red-600">{subErr.totalMarks}</p>
                      ) : null}
                    </div>

                    <div className="md:col-span-2 md:pt-6">
                      <button
                        type="button"
                        onClick={() => handleRemoveSubject(idx)}
                        disabled={subjects.length <= 1}
                        className="w-full h-[44px] px-3 rounded-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 text-sm font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto h-[44px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              {isSaving ? 'Saving...' : editingId ? 'Update Exam' : 'Save Exam'}
            </button>
          </div>
        </form>
      </section>

      {/* Search & Filter Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="filter-search" className={LABEL_CLASS}>
              Search Exam Name
            </label>
            <div className="relative">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="filter-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by exam name..."
                className={`${INPUT_CLASS} pl-10`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-class" className={LABEL_CLASS}>
              Filter Class
            </label>
            <select
              id="filter-class"
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">All Classes</option>
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-year" className={LABEL_CLASS}>
              Filter Year
            </label>
            <select
              id="filter-year"
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">All Years</option>
              {YEAR_OPTIONS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterClass('');
                setFilterYear('');
              }}
              className="w-full h-[44px] px-4 rounded-[10px] bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </section>

      {/* Exam List / Error / Empty State */}
      {listError ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-bold text-red-800">{listError}</h3>
              <p className="text-sm text-red-600 mt-0.5">{MESSAGES.SERVER_UNREACHABLE}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadExams}
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-[18px] h-[18px]" />
            <span>Retry</span>
          </button>
        </div>
      ) : loadingList ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center text-sm text-slate-500">
          Loading exams...
        </div>
      ) : exams.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <ClipboardListIcon className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">No Exams Found</h3>
          <p className="text-sm text-slate-500">
            Add a new exam using the form above to get started.
          </p>
          <button
            type="button"
            onClick={() => formNameInputRef.current && formNameInputRef.current.focus()}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <PlusIcon className="w-[18px] h-[18px]" />
            <span>Create Exam</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {exams.map((exam) => (
              <ExamCard key={exam._id || exam.id} exam={exam} onEdit={handleEditExam} />
            ))}
          </section>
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
            itemLabel="exams"
          />
        </div>
      )}
    </div>
  );
}
