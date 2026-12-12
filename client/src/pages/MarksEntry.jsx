import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MarksRow from '../components/MarksRow';
import StudentMarksModal from '../components/StudentMarksModal';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  DownloadIcon,
  FilterIcon,
  RefreshIcon,
  UploadIcon,
  UsersIcon,
} from '../components/Icons';
import { getExams, getMarks, saveMarks } from '../services/examService';
import { getStudents } from '../services/studentService';
import { getAssigns } from '../services/teacherService';
import { MESSAGES } from '../constants/messages';
import { downloadMarksTemplate, parseMarksExcelFile } from '../utils/marksExcel';

function normalizeClassBase(name) {
  return String(name || '').replace(/-[A-Za-z0-9]+$/, '').trim();
}

function doesAssignmentMatchStudent(assignmentClass, studentClass, studentSection = '') {
  const aKey = String(assignmentClass || '').trim().toLowerCase();
  const sKey = String(studentClass || '').trim().toLowerCase();
  if (!aKey || !sKey) return false;
  if (aKey === sKey) return true;
  if (studentSection) {
    const sec = String(studentSection || '').trim().toLowerCase();
    return aKey === `${sKey}-${sec}` || aKey === `${sKey} ${sec}`;
  }
  return aKey.startsWith(`${sKey}-`) || aKey.startsWith(`${sKey} `);
}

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

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export default function MarksEntry() {
  const [exams, setExams] = useState([]);
  const [allowedClasses, setAllowedClasses] = useState(null);
  const [teacherAssignments, setTeacherAssignments] = useState(null);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedExamId, setSelectedExamId] = useState('');

  const [students, setStudents] = useState([]);
  const [savedMarksList, setSavedMarksList] = useState([]);

  // draftMarks: { [studentId]: { [subject]: string } }
  const [draftMarks, setDraftMarks] = useState({});
  // absentMap: { [studentId]: boolean }
  const [absentMap, setAbsentMap] = useState({});
  // rowErrors: { [studentId]: { [subject]: string } }
  const [rowErrors, setRowErrors] = useState({});

  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Excel upload & duplicate row options
  const fileInputRef = useRef(null);
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [duplicateMode, setDuplicateMode] = useState('skip'); // 'skip' | 'overwrite'
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadPreview, setUploadPreview] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const [isUploadingExcel, setIsUploadingExcel] = useState(false);
  const [allowDuplicateRow, setAllowDuplicateRow] = useState(false);
  const [modalStudentId, setModalStudentId] = useState(null);

  const loadExams = useCallback(async () => {
    setLoadingExams(true);
    setFetchError('');
    try {
      let isTeacher = false;
      try {
        const rawUser = window.localStorage.getItem('user');
        const parsedUser = rawUser ? JSON.parse(rawUser) : null;
        const role = String((parsedUser && parsedUser.role) || '').toLowerCase();
        const extras = Array.isArray(parsedUser && parsedUser.extraRoles)
          ? parsedUser.extraRoles.map((r) => String(r || '').toLowerCase())
          : [];
        isTeacher = role === 'teacher' && extras.length === 0;
      } catch {
        isTeacher = false;
      }

      const [res, assignRes] = await Promise.all([
        getExams(),
        isTeacher ? getAssigns().catch(() => ({ data: [] })) : Promise.resolve(null),
      ]);

      let assignedSet = null;
      if (isTeacher && assignRes) {
        const assigns = Array.isArray(assignRes.data) ? assignRes.data : [];
        setTeacherAssignments(assigns);
        const baseClasses = Array.from(
          new Set(assigns.map((a) => normalizeClassBase(a.className)).filter(Boolean))
        );
        assignedSet = new Set(baseClasses);
        setAllowedClasses(baseClasses);
      } else {
        setTeacherAssignments(null);
        setAllowedClasses(null);
      }

      const rawList = Array.isArray(res.data) ? res.data : [];
      const list = assignedSet
        ? rawList.filter((ex) => assignedSet.has(normalizeClassBase(ex.className)))
        : rawList;
      setExams(list);
      if (list.length > 0 && !selectedExamId) {
        setSelectedExamId(list[0]._id);
        setSelectedClass(list[0].className || '');
      } else if (assignedSet && list.length === 0 && !selectedClass) {
        const firstAssigned = Array.from(assignedSet)[0] || '';
        setSelectedClass(firstAssigned);
      }
    } catch (err) {
      setFetchError(err.message || MESSAGES.SERVER_UNREACHABLE);
    } finally {
      setLoadingExams(false);
    }
  }, [selectedExamId, selectedClass]);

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

  const loadExamData = useCallback(async () => {
    if (!selectedExam) {
      setStudents([]);
      setSavedMarksList([]);
      return;
    }

    setLoadingData(true);
    setFetchError('');
    setFormError('');
    try {
      const [studentsRes, marksRes] = await Promise.all([
        getStudents({ class_name: selectedExam.className, status: 'active' }),
        getMarks(selectedExam._id),
      ]);

      const rawStudentList = Array.isArray(studentsRes.data) ? studentsRes.data : [];
      const studentList =
        Array.isArray(teacherAssignments) && teacherAssignments.length > 0
          ? rawStudentList.filter((st) =>
              teacherAssignments.some((a) =>
                doesAssignmentMatchStudent(a.className, st.class_name, st.section)
              )
            )
          : rawStudentList;
      const marksList = Array.isArray(marksRes.data) ? marksRes.data : [];
      setStudents(studentList);
      setSavedMarksList(marksList);
      setDraftMarks({});
      setAbsentMap({});
      setRowErrors({});
    } catch (err) {
      setFetchError(err.message || MESSAGES.SERVER_UNREACHABLE);
    } finally {
      setLoadingData(false);
    }
  }, [selectedExam, teacherAssignments]);

  useEffect(() => {
    loadExamData();
  }, [loadExamData]);

  // Organize saved marks by studentId -> subject -> markDoc
  const savedByStudent = useMemo(() => {
    const map = {};
    savedMarksList.forEach((m) => {
      const sid = String(m.studentId);
      if (!map[sid]) map[sid] = {};
      map[sid][m.subject] = m;
    });
    return map;
  }, [savedMarksList]);

  const stats = useMemo(() => {
    const totalStudents = students.length;
    const subjects = selectedExam ? selectedExam.subjects || [] : [];
    let marksEntered = 0;
    let absent = 0;

    students.forEach((st) => {
      const sid = String(st._id || st.id);
      const saved = savedByStudent[sid] || {};
      const savedValues = Object.values(saved);
      const hasSavedAbsent = savedValues.some((v) => v.isAbsent);
      const isMarkedAbsent = hasSavedAbsent || Boolean(absentMap[sid]);

      if (isMarkedAbsent) {
        absent += 1;
      }

      if (
        subjects.length > 0 &&
        subjects.every((sub) => Boolean(saved[sub.subject]))
      ) {
        marksEntered += 1;
      }
    });

    const pending = Math.max(0, totalStudents - marksEntered);
    return { totalStudents, marksEntered, pending, absent };
  }, [students, selectedExam, savedByStudent, absentMap]);

  function handleClassChange(newClass) {
    setSelectedClass(newClass);
    setSuccessMsg('');
    setFormError('');
    if (!newClass) return;
    const matching = exams.filter((ex) => ex.className === newClass);
    if (matching.length > 0) {
      setSelectedExamId(matching[0]._id);
    } else {
      setSelectedExamId('');
    }
  }

  function handleExamChange(newExamId) {
    setSelectedExamId(newExamId);
    setSuccessMsg('');
    setFormError('');
    const found = exams.find((ex) => ex._id === newExamId);
    if (found && found.className) {
      setSelectedClass(found.className);
    }
  }

  function handleMarksChange(studentId, subject, val) {
    setSuccessMsg('');
    setFormError('');
    setDraftMarks((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [subject]: val,
      },
    }));

    if (selectedExam) {
      const subObj = (selectedExam.subjects || []).find((s) => s.subject === subject);
      const total = subObj ? Number(subObj.totalMarks) : 100;
      let errMsg = '';
      if (String(val).trim() !== '') {
        const num = Number(val);
        if (!Number.isFinite(num) || num < 0 || num > total) {
          errMsg = 'Marks must be between 0 and total marks.';
        }
      }
      setRowErrors((prev) => ({
        ...prev,
        [studentId]: {
          ...(prev[studentId] || {}),
          [subject]: errMsg,
        },
      }));
    }
  }

  function handleAbsentChange(studentId, checked) {
    setSuccessMsg('');
    setFormError('');
    setAbsentMap((prev) => ({
      ...prev,
      [studentId]: checked,
    }));
    if (checked) {
      setRowErrors((prev) => ({
        ...prev,
        [studentId]: {},
      }));
    }
  }

  async function handleSaveAll(e) {
    e.preventDefault();
    if (!selectedExam) return;

    setFormError('');
    setSuccessMsg('');

    if (selectedExam.status === 'Published') {
      setFormError('Cannot enter marks for a published exam.');
      return;
    }

    const subjects = selectedExam.subjects || [];
    const entries = [];
    const nextRowErrors = {};
    let hasValidationError = false;

    students.forEach((st) => {
      const sid = String(st._id || st.id);
      const saved = savedByStudent[sid] || {};
      const isStudentAbsent = Boolean(absentMap[sid]);
      const studentDraft = draftMarks[sid] || {};

      subjects.forEach((sub) => {
        if (saved[sub.subject]) return;

        if (isStudentAbsent) {
          entries.push({
            studentId: sid,
            subject: sub.subject,
            marksObtained: -1,
            isAbsent: true,
          });
          return;
        }

        const rawVal = studentDraft[sub.subject];
        if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') {
          return;
        }

        const num = Number(rawVal);
        if (!Number.isFinite(num) || num < 0 || num > Number(sub.totalMarks)) {
          hasValidationError = true;
          if (!nextRowErrors[sid]) nextRowErrors[sid] = {};
          nextRowErrors[sid][sub.subject] = 'Marks must be between 0 and total marks.';
          return;
        }

        entries.push({
          studentId: sid,
          subject: sub.subject,
          marksObtained: num,
          isAbsent: false,
        });
      });
    });

    if (hasValidationError) {
      setRowErrors(nextRowErrors);
      setFormError('Marks must be between 0 and total marks.');
      return;
    }

    if (entries.length === 0) {
      setFormError('Enter marks or mark absent for at least one student.');
      return;
    }

    setIsSaving(true);
    try {
      await saveMarks(selectedExam._id, { entries });
      setSuccessMsg('Marks saved successfully.');
      await loadExamData();
    } catch (err) {
      setFormError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setIsSaving(false);
    }
  }

  const allowedSubjectsForExam = useMemo(() => {
    if (!selectedExam || !Array.isArray(teacherAssignments)) return null;
    const subjects = teacherAssignments
      .filter((a) => doesAssignmentMatchStudent(a.className, selectedExam.className))
      .map((a) => String(a.subject || '').trim())
      .filter(Boolean);
    return Array.from(new Set(subjects));
  }, [selectedExam, teacherAssignments]);

  function handleDownloadTemplate() {
    if (!selectedExam) return;
    downloadMarksTemplate({
      exam: selectedExam,
      students,
      savedByStudent,
      allowedSubjects: allowedSubjectsForExam,
    });
  }

  const processExcelFile = useCallback(
    async (file, mode) => {
      if (!file || !selectedExam) return;
      setIsParsingExcel(true);
      setUploadError('');
      try {
        const result = await parseMarksExcelFile({
          file,
          exam: selectedExam,
          students,
          savedByStudent,
          duplicateMode: mode,
          allowedSubjects: allowedSubjectsForExam,
        });
        setUploadPreview(result);
      } catch (err) {
        setUploadPreview(null);
        setUploadError(err.message || 'Unable to read Excel/CSV file.');
      } finally {
        setIsParsingExcel(false);
      }
    },
    [selectedExam, students, savedByStudent, allowedSubjectsForExam]
  );

  function handleExcelFileChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUploadedFile(file);
    setSuccessMsg('');
    setFormError('');
    processExcelFile(file, duplicateMode);
  }

  function handleDuplicateModeChange(nextMode) {
    setDuplicateMode(nextMode);
    if (uploadedFile) {
      processExcelFile(uploadedFile, nextMode);
    }
  }

  function handleApplyExcelToForm() {
    if (!uploadPreview) return;
    setDraftMarks((prev) => {
      const next = { ...prev };
      Object.entries(uploadPreview.draftUpdates || {}).forEach(([sid, subjMap]) => {
        next[sid] = { ...(next[sid] || {}), ...subjMap };
      });
      return next;
    });
    setAbsentMap((prev) => ({
      ...prev,
      ...(uploadPreview.absentUpdates || {}),
    }));
    setSuccessMsg(
      `Loaded ${uploadPreview.summary.entriesCount} mark entries from Excel into the form. Review and click "Save All Marks".`
    );
    setShowUploadPanel(false);
  }

  async function handleUploadAndSaveExcel() {
    if (!selectedExam || !uploadPreview) return;
    if (selectedExam.status === 'Published') {
      setUploadError('Cannot enter marks for a published exam.');
      return;
    }
    if (!uploadPreview.entries || uploadPreview.entries.length === 0) {
      setUploadError('No valid new or updatable marks entries found to save.');
      return;
    }

    setIsUploadingExcel(true);
    setUploadError('');
    setFormError('');
    setSuccessMsg('');
    try {
      const res = await saveMarks(selectedExam._id, {
        entries: uploadPreview.entries,
        duplicateMode,
      });
      setSuccessMsg(
        (res && res.message) ||
          `Uploaded and saved ${uploadPreview.entries.length} marks entries.`
      );
      setUploadedFile(null);
      setUploadPreview(null);
      setShowUploadPanel(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadExamData();
    } catch (err) {
      setUploadError(err.message || MESSAGES.SAVE_FAILED);
    } finally {
      setIsUploadingExcel(false);
    }
  }

  function handleDuplicateRow(sourceStudentId) {
    if (!selectedExam) return;
    const subjects = selectedExam.subjects || [];
    const sourceSaved = savedByStudent[sourceStudentId] || {};
    const sourceDraft = draftMarks[sourceStudentId] || {};
    const sourceIsSavedAbsent = Object.values(sourceSaved).some((m) => m.isAbsent);
    const sourceIsAbsent = sourceIsSavedAbsent || Boolean(absentMap[sourceStudentId]);

    const sourceValues = {};
    subjects.forEach((sub) => {
      const saved = sourceSaved[sub.subject];
      if (saved && !saved.isAbsent) {
        sourceValues[sub.subject] = String(saved.marksObtained);
      } else if (sourceDraft[sub.subject] !== undefined && String(sourceDraft[sub.subject]).trim() !== '') {
        sourceValues[sub.subject] = String(sourceDraft[sub.subject]);
      }
    });

    if (!sourceIsAbsent && Object.keys(sourceValues).length === 0) {
      setFormError('Enter marks or mark Absent in this row first before copying.');
      return;
    }

    let copiedCount = 0;
    const nextDraft = { ...draftMarks };
    const nextAbsent = { ...absentMap };

    students.forEach((st) => {
      const sid = String(st._id || st.id);
      if (sid === String(sourceStudentId)) return;
      const targetSaved = savedByStudent[sid] || {};
      const targetAllSaved =
        subjects.length > 0 && subjects.every((sub) => Boolean(targetSaved[sub.subject]));
      if (targetAllSaved) return;

      const targetDraft = { ...(nextDraft[sid] || {}) };
      const hasAnyTargetDraft = Object.values(targetDraft).some(
        (v) => v !== undefined && String(v).trim() !== ''
      );
      const targetAlreadyAbsent =
        Object.values(targetSaved).some((m) => m.isAbsent) || Boolean(nextAbsent[sid]);

      if (hasAnyTargetDraft || targetAlreadyAbsent) return;

      if (sourceIsAbsent) {
        nextAbsent[sid] = true;
        copiedCount += 1;
      } else {
        let rowChanged = false;
        subjects.forEach((sub) => {
          if (!targetSaved[sub.subject] && sourceValues[sub.subject] !== undefined) {
            targetDraft[sub.subject] = sourceValues[sub.subject];
            rowChanged = true;
          }
        });
        if (rowChanged) {
          nextDraft[sid] = targetDraft;
          copiedCount += 1;
        }
      }
    });

    setDraftMarks(nextDraft);
    setAbsentMap(nextAbsent);
    setFormError('');
    if (copiedCount > 0) {
      setSuccessMsg(`Copied row marks to ${copiedCount} empty student row(s).`);
    } else {
      setSuccessMsg('No empty student rows left to copy into.');
    }
  }

  const modalStudentIndex = useMemo(() => {
    if (!modalStudentId) return -1;
    return students.findIndex((st) => String(st._id || st.id) === String(modalStudentId));
  }, [students, modalStudentId]);

  const modalStudent = modalStudentIndex >= 0 ? students[modalStudentIndex] : null;

  async function handleSaveStudentFromModal({ studentId, entries, advanceNext }) {
    if (!selectedExam) return;
    await saveMarks(selectedExam._id, {
      entries,
      duplicateMode: 'overwrite',
    });
    setSuccessMsg(`Marks saved for ${modalStudent ? modalStudent.student_name : 'student'}.`);
    await loadExamData();
    if (advanceNext && modalStudentIndex >= 0 && modalStudentIndex + 1 < students.length) {
      const nextStudent = students[modalStudentIndex + 1];
      setModalStudentId(String(nextStudent._id || nextStudent.id));
    } else {
      setModalStudentId(null);
    }
  }

  const isPublished = selectedExam && selectedExam.status === 'Published';

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards - V2 Premium */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Students</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1">{stats.totalStudents}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
            <UsersIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Marks Entered</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1">{stats.marksEntered}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-green-50 text-green-600 flex items-center justify-center">
            <CheckCircleIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Pending</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1">{stats.pending}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
            <ClockIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Absent</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1">{stats.absent}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
            <AlertCircleIcon className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Exam + Class Selection Card */}
      <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="marks-class-select" className={LABEL_CLASS}>
              Select Class
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="marks-class-select"
                value={selectedClass}
                onChange={(e) => handleClassChange(e.target.value)}
                className={SELECT_CLASS}
              >
                {!allowedClasses ? <option value="">All Classes</option> : null}
                {(allowedClasses && allowedClasses.length > 0 ? allowedClasses : CLASS_OPTIONS).map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="marks-exam-select" className={LABEL_CLASS}>
              Select Exam <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <ClipboardListIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="marks-exam-select"
                value={selectedExamId}
                onChange={(e) => handleExamChange(e.target.value)}
                disabled={loadingExams}
                className={SELECT_CLASS}
              >
                <option value="">-- Select Exam --</option>
                {filteredExams.map((ex) => (
                  <option key={ex._id} value={ex._id}>
                    {ex.name} ({ex.className} - {ex.academicYear}) [{ex.status}]
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {selectedExam ? (
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-slate-900">{selectedExam.name}</span>
                <span className="text-xs text-slate-500">• {selectedExam.className}</span>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                    isPublished
                      ? 'bg-green-100 text-green-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {selectedExam.status}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(selectedExam.subjects || []).map((sub) => (
                  <span
                    key={sub.subject}
                    className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700"
                  >
                    {sub.subject}: {sub.totalMarks}
                  </span>
                ))}
              </div>
            </div>

            {/* Bulk Excel Upload & Duplicate Row Controls */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="h-[40px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <DownloadIcon className="w-4 h-4 text-slate-600" />
                  <span>Download Excel Template</span>
                </button>

                <button
                  type="button"
                  disabled={isPublished}
                  onClick={() => setShowUploadPanel((prev) => !prev)}
                  className="h-[40px] px-4 rounded-[10px] bg-blue-50 border border-blue-200 hover:bg-blue-100 text-xs sm:text-sm font-semibold text-blue-700 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <UploadIcon className="w-4 h-4" />
                  <span>{showUploadPanel ? 'Hide Excel Upload' : 'Upload Marks (Excel / CSV)'}</span>
                </button>
              </div>

              {!isPublished ? (
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-[10px] border border-slate-200 bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowDuplicateRow}
                    onChange={(e) => setAllowDuplicateRow(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                  />
                  <span>Duplicate Row Option (Copy to empty rows)</span>
                </label>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Excel / CSV Bulk Upload Panel */}
      {selectedExam && showUploadPanel && !isPublished ? (
        <div className="bg-white rounded-[16px] border border-blue-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Upload Marks from Excel / CSV
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Download the template above, fill marks (or <span className="font-semibold">AB</span> for absent), and upload to update all students at once.
              </p>
            </div>
            <label className="inline-flex items-center justify-center h-[40px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer shrink-0 transition-colors">
              <UploadIcon className="w-4 h-4 mr-2" />
              <span>{uploadedFile ? 'Choose Another File' : 'Select Excel / CSV File'}</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleExcelFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Duplicate / Existing Row Option */}
          <div className="bg-slate-50 rounded-[12px] border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-800">
                Duplicate / Existing Row Handling
              </p>
              <p className="text-xs text-slate-500">
                Choose whether duplicate student rows in Excel or already-saved marks should be skipped or updated.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="duplicateMode"
                  value="skip"
                  checked={duplicateMode === 'skip'}
                  onChange={() => handleDuplicateModeChange('skip')}
                  className="text-blue-700 focus:ring-blue-700"
                />
                <span>Skip duplicate rows</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="duplicateMode"
                  value="overwrite"
                  checked={duplicateMode === 'overwrite'}
                  onChange={() => handleDuplicateModeChange('overwrite')}
                  className="text-blue-700 focus:ring-blue-700"
                />
                <span>Overwrite / update existing</span>
              </label>
            </div>
          </div>

          {isParsingExcel ? (
            <p className="text-sm text-slate-500">Reading Excel file...</p>
          ) : null}

          {uploadError ? (
            <div className="bg-red-50 border border-red-200 rounded-[12px] p-3 text-xs sm:text-sm font-medium text-red-700 flex items-center gap-2">
              <AlertCircleIcon className="w-4 h-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          ) : null}

          {uploadPreview ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-[10px] border border-slate-200 p-3 bg-slate-50">
                  <p className="text-xs text-slate-500">Matched Students</p>
                  <p className="text-lg font-bold text-slate-900">
                    {uploadPreview.summary.matchedStudents}
                  </p>
                </div>
                <div className="rounded-[10px] border border-slate-200 p-3 bg-slate-50">
                  <p className="text-xs text-slate-500">Entries Ready</p>
                  <p className="text-lg font-bold text-blue-700">
                    {uploadPreview.summary.entriesCount}
                  </p>
                </div>
                <div className="rounded-[10px] border border-slate-200 p-3 bg-slate-50">
                  <p className="text-xs text-slate-500">
                    {duplicateMode === 'skip' ? 'Skipped Duplicates' : 'Existing to Update'}
                  </p>
                  <p className="text-lg font-bold text-amber-700">
                    {duplicateMode === 'skip'
                      ? uploadPreview.summary.skippedDuplicates
                      : uploadPreview.summary.existingOverwriteCount}
                  </p>
                </div>
                <div className="rounded-[10px] border border-slate-200 p-3 bg-slate-50">
                  <p className="text-xs text-slate-500">Row Errors</p>
                  <p className="text-lg font-bold text-red-600">
                    {uploadPreview.summary.errorCount}
                  </p>
                </div>
              </div>

              {uploadPreview.errors.length > 0 ? (
                <div className="bg-amber-50 border border-amber-200 rounded-[12px] p-3 max-h-36 overflow-y-auto">
                  <p className="text-xs font-semibold text-amber-800 mb-1">
                    Rows with issues (will be ignored unless fixed):
                  </p>
                  <ul className="text-xs text-amber-800 space-y-0.5 list-disc pl-4">
                    {uploadPreview.errors.slice(0, 20).map((errItem, idx) => (
                      <li key={idx}>
                        Row {errItem.rowNumber} ({errItem.studentLabel}): {errItem.message}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleApplyExcelToForm}
                  disabled={uploadPreview.summary.entriesCount === 0}
                  className="h-[40px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
                >
                  Preview in Form
                </button>
                <button
                  type="button"
                  onClick={handleUploadAndSaveExcel}
                  disabled={isUploadingExcel || uploadPreview.summary.entriesCount === 0}
                  className="h-[40px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {isUploadingExcel ? 'Uploading & Saving...' : 'Upload & Save All Now'}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Fetch Error with Retry */}
      {fetchError ? (
        <div className="bg-red-50 border border-red-200 rounded-[16px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700">{fetchError}</p>
              {fetchError === MESSAGES.SERVER_UNREACHABLE ? (
                <p className="text-xs text-red-600 mt-0.5">Please check your connection and try again.</p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              loadExams();
              loadExamData();
            }}
            className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-sm font-semibold text-red-700 hover:bg-red-100 inline-flex items-center gap-2 cursor-pointer shrink-0"
          >
            <RefreshIcon className="w-4 h-4" />
            Retry
          </button>
        </div>
      ) : null}

      {/* Published Exam Warning */}
      {isPublished ? (
        <div className="bg-amber-50 border border-amber-200 rounded-[16px] p-4 flex items-center gap-3 text-sm font-medium text-amber-800">
          <AlertCircleIcon className="w-5 h-5 text-amber-600 shrink-0" />
          <span>Cannot enter marks for a published exam.</span>
        </div>
      ) : null}

      {/* Form Error / Success Banner */}
      {formError ? (
        <div className="bg-red-50 border border-red-200 rounded-[16px] p-4 flex items-center gap-3 text-sm font-medium text-red-700">
          <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0" />
          <span>{formError}</span>
        </div>
      ) : null}

      {successMsg ? (
        <div className="bg-green-50 border border-green-200 rounded-[16px] p-4 flex items-center gap-3 text-sm font-medium text-green-700">
          <CheckCircleIcon className="w-5 h-5 text-green-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {/* Main Content: Loading / Empty / Student Marks Rows */}
      {loadingExams || loadingData ? (
        <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-10 text-center text-sm text-slate-500">
          Loading data...
        </div>
      ) : !selectedExam ? (
        <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <ClipboardListIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Exam Selected</h3>
          <p className="text-sm text-slate-500 mt-1">
            Select a class and exam above to enter student marks.
          </p>
          <button
            type="button"
            onClick={loadExams}
            className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            Refresh Exams
          </button>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            No students found in {selectedExam.className}.
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Admit students first or select another exam.
          </p>
          <button
            type="button"
            onClick={loadExamData}
            className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            Refresh List
          </button>
        </div>
      ) : (
        <form onSubmit={handleSaveAll} className="space-y-4">
          <div className="space-y-4">
            {students.map((student) => {
              const sid = String(student._id || student.id);
              const savedForStudent = savedByStudent[sid] || {};
              const isSavedAbsent = Object.values(savedForStudent).some((m) => m.isAbsent);
              const isAbsent = isSavedAbsent || Boolean(absentMap[sid]);

              return (
                <MarksRow
                  key={sid}
                  student={student}
                  subjects={selectedExam.subjects || []}
                  draftMarks={draftMarks[sid] || {}}
                  savedMarks={savedForStudent}
                  isAbsent={isAbsent}
                  isSavedAbsent={isSavedAbsent}
                  isPublished={isPublished}
                  errors={rowErrors[sid] || {}}
                  allowDuplicateRow={allowDuplicateRow}
                  onMarksChange={handleMarksChange}
                  onAbsentChange={handleAbsentChange}
                  onDuplicateRow={handleDuplicateRow}
                  onOpenStudentModal={(st) => setModalStudentId(String(st._id || st.id))}
                />
              );
            })}
          </div>

          <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              Marks entered for all students will be saved together.
            </p>
            <button
              type="submit"
              disabled={isSaving || isPublished}
              className="w-full sm:w-auto h-[44px] px-6 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors"
            >
              {isSaving ? 'Saving...' : 'Save All Marks'}
            </button>
          </div>
        </form>
      )}

      <StudentMarksModal
        isOpen={Boolean(modalStudent)}
        student={modalStudent}
        exam={selectedExam}
        subjects={selectedExam ? selectedExam.subjects || [] : []}
        savedMarks={modalStudent ? savedByStudent[String(modalStudent._id || modalStudent.id)] || {} : {}}
        draftMarks={modalStudent ? draftMarks[String(modalStudent._id || modalStudent.id)] || {} : {}}
        initialAbsent={modalStudent ? Boolean(absentMap[String(modalStudent._id || modalStudent.id)]) : false}
        isPublished={Boolean(isPublished)}
        hasNextStudent={modalStudentIndex >= 0 && modalStudentIndex + 1 < students.length}
        onClose={() => setModalStudentId(null)}
        onSaveStudent={handleSaveStudentFromModal}
      />
    </div>
  );
}
