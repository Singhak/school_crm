import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReportCard from '../components/ReportCard';
import StudentCard from '../components/StudentCard';
import Pagination from '../components/Pagination';
import Toast from '../components/Toast';
import ViewModeToggle from '../components/ViewModeToggle';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  DownloadIcon,
  LayersIcon,
  PlusIcon,
  SearchIcon,
  UploadIcon,
  UsersIcon,
  XCircleIcon,
} from '../components/Icons';
import { SERVER_ERROR_MSG } from '../services/api';
import {
  bulkCreateStudents,
  createStudent,
  getStudents,
} from '../services/studentService';
import { MESSAGES } from '../constants/messages';
import {
  downloadStudentTemplate,
  parseStudentExcelFile,
} from '../utils/studentExcel';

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

const MODAL_INPUT_CLASS =
  'w-full h-[42px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

function canManageStudentAdmissions() {
  try {
    const raw = window.localStorage.getItem('user');
    const u = raw ? JSON.parse(raw) : null;
    const primary = String((u && u.role) || '').toLowerCase();
    const extras = Array.isArray(u && u.extraRoles)
      ? u.extraRoles.map((r) => String(r || '').toLowerCase())
      : [];
    const all = new Set([primary, ...extras].filter(Boolean));
    return (
      all.has('principal') ||
      all.has('owner') ||
      all.has('admin') ||
      all.has('schooladmin')
    );
  } catch {
    return false;
  }
}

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
  const canAddStudent = useMemo(() => canManageStudentAdmissions(), []);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(SERVER_ERROR_MSG);
  const [toastTone, setToastTone] = useState('error');

  // Single Add Student modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    student_name: '',
    parent_name: '',
    mobile: '',
    class_name: 'Class 1',
    section: 'A',
    roll_no: '',
    gender: '',
    address: '',
  });
  const [addError, setAddError] = useState('');
  const [addSaving, setAddSaving] = useState(false);

  // Bulk Upload modal
  const bulkFileRef = useRef(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkPreview, setBulkPreview] = useState(null);
  const [bulkError, setBulkError] = useState('');
  const [bulkUploading, setBulkUploading] = useState(false);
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

  async function handleCreateStudent(e) {
    e.preventDefault();
    setAddError('');
    setAddSaving(true);
    try {
      const res = await createStudent(addForm);
      setAddModalOpen(false);
      setAddForm({
        student_name: '',
        parent_name: '',
        mobile: '',
        class_name: 'Class 1',
        section: 'A',
        roll_no: '',
        gender: '',
        address: '',
      });
      setToastTone('success');
      setToastMessage((res && res.message) || 'Student added successfully.');
      setToastOpen(true);
      await loadStudents();
    } catch (err) {
      setAddError((err && err.message) || 'Unable to add student.');
    } finally {
      setAddSaving(false);
    }
  }

  async function handleBulkFileChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setBulkError('');
    try {
      const parsed = await parseStudentExcelFile(file);
      setBulkPreview(parsed);
    } catch (err) {
      setBulkPreview(null);
      setBulkError((err && err.message) || 'Unable to read Excel/CSV file.');
    }
  }

  async function handleUploadStudents() {
    if (!bulkPreview || bulkPreview.validStudents.length === 0) {
      setBulkError('No valid student rows to upload.');
      return;
    }
    setBulkUploading(true);
    setBulkError('');
    try {
      const res = await bulkCreateStudents(bulkPreview.validStudents);
      setBulkModalOpen(false);
      setBulkPreview(null);
      if (bulkFileRef.current) bulkFileRef.current.value = '';
      setToastTone('success');
      setToastMessage((res && res.message) || 'Students uploaded successfully.');
      setToastOpen(true);
      await loadStudents();
    } catch (err) {
      setBulkError((err && err.message) || 'Unable to upload students.');
    } finally {
      setBulkUploading(false);
    }
  }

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

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
            {canAddStudent ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAddError('');
                    setAddModalOpen(true);
                  }}
                  className="h-[40px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Add Student</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBulkError('');
                    setBulkPreview(null);
                    setBulkModalOpen(true);
                  }}
                  className="h-[40px] px-3.5 rounded-[10px] border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs sm:text-sm font-semibold text-blue-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <UploadIcon className="w-4 h-4" />
                  <span>Bulk Upload</span>
                </button>
              </>
            ) : null}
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
        title={toastMessage}
        tone={toastTone}
        subtitle={toastTone === 'error' ? MESSAGES.SERVER_RETRY_SUBTITLE : ''}
        onRetry={toastTone === 'error' ? loadStudents : undefined}
        onClose={() => setToastOpen(false)}
      />

      {/* Single Add Student Modal */}
      {addModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Add New Student</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <XCircleIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="p-5 overflow-y-auto space-y-3.5">
              {addError ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs font-medium text-red-700 flex items-center gap-2">
                  <AlertCircleIcon className="w-4 h-4 shrink-0" />
                  <span>{addError}</span>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>
                    Student Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addForm.student_name}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, student_name: e.target.value }))
                    }
                    placeholder="Full name"
                    className={MODAL_INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Parent Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addForm.parent_name}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, parent_name: e.target.value }))
                    }
                    placeholder="Father / Mother name"
                    className={MODAL_INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLASS}>
                    Mobile (10 digits) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={addForm.mobile}
                    onChange={(e) =>
                      setAddForm((prev) => ({
                        ...prev,
                        mobile: e.target.value.replace(/\D/g, ''),
                      }))
                    }
                    placeholder="9876543210"
                    className={MODAL_INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Class <span className="text-red-600">*</span>
                  </label>
                  <select
                    value={addForm.class_name}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, class_name: e.target.value }))
                    }
                    className={MODAL_INPUT_CLASS}
                  >
                    {CLASS_OPTIONS.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Section <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addForm.section}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, section: e.target.value }))
                    }
                    placeholder="A"
                    className={MODAL_INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Roll No</label>
                  <input
                    type="text"
                    value={addForm.roll_no}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, roll_no: e.target.value }))
                    }
                    placeholder="Optional"
                    className={MODAL_INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>Gender</label>
                  <select
                    value={addForm.gender}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, gender: e.target.value }))
                    }
                    className={MODAL_INPUT_CLASS}
                  >
                    <option value="">-- Select --</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Address</label>
                <input
                  type="text"
                  value={addForm.address}
                  onChange={(e) =>
                    setAddForm((prev) => ({ ...prev, address: e.target.value }))
                  }
                  placeholder="Optional"
                  className={MODAL_INPUT_CLASS}
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="h-[40px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSaving}
                  className="h-[40px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {addSaving ? 'Saving...' : 'Add Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Bulk Upload Students Modal */}
      {bulkModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Bulk Upload Students (Excel / CSV)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Download the template, fill student rows, and upload to admit all at once.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <XCircleIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={downloadStudentTemplate}
                  className="h-[40px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-2 cursor-pointer"
                >
                  <DownloadIcon className="w-4 h-4" />
                  <span>Download Excel Template</span>
                </button>

                <label className="h-[40px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
                  <UploadIcon className="w-4 h-4" />
                  <span>Select Excel / CSV File</span>
                  <input
                    ref={bulkFileRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleBulkFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              {bulkError ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs font-medium text-red-700 flex items-center gap-2">
                  <AlertCircleIcon className="w-4 h-4 shrink-0" />
                  <span>{bulkError}</span>
                </div>
              ) : null}

              {bulkPreview ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Total Rows</p>
                      <p className="text-lg font-bold text-slate-900">{bulkPreview.totalRows}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Valid Students</p>
                      <p className="text-lg font-bold text-green-700">
                        {bulkPreview.validStudents.length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Row Errors</p>
                      <p className="text-lg font-bold text-red-600">
                        {bulkPreview.errors.length}
                      </p>
                    </div>
                  </div>

                  {bulkPreview.errors.length > 0 ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 max-h-32 overflow-y-auto">
                      <p className="text-xs font-semibold text-amber-800 mb-1">
                        Rows with errors (will be skipped):
                      </p>
                      <ul className="text-xs text-amber-800 space-y-0.5 list-disc pl-4">
                        {bulkPreview.errors.slice(0, 15).map((errItem, idx) => (
                          <li key={idx}>
                            Row {errItem.rowNumber} ({errItem.label}): {errItem.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                className="h-[38px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  bulkUploading || !bulkPreview || bulkPreview.validStudents.length === 0
                }
                onClick={handleUploadStudents}
                className="h-[38px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {bulkUploading ? 'Uploading...' : 'Upload & Save Students'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
