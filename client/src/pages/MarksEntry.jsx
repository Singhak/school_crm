import React, { useCallback, useEffect, useMemo, useState } from 'react';
import MarksRow from '../components/MarksRow';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  FilterIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import { getExams, getMarks, saveMarks } from '../services/examService';
import { getStudents } from '../services/studentService';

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
      setFetchError(err.message || 'Server chal raha hai? Check karo');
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

      const studentList = Array.isArray(studentsRes.data) ? studentsRes.data : [];
      const marksList = Array.isArray(marksRes.data) ? marksRes.data : [];
      setStudents(studentList);
      setSavedMarksList(marksList);
      setDraftMarks({});
      setAbsentMap({});
      setRowErrors({});
    } catch (err) {
      setFetchError(err.message || 'Server chal raha hai? Check karo');
    } finally {
      setLoadingData(false);
    }
  }, [selectedExam]);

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
          errMsg = 'Marks 0 se Total Marks ke beech me hone chahiye';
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
      setFormError('Published Exam me Marks nahi dal sakte');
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
          nextRowErrors[sid][sub.subject] = 'Marks 0 se Total Marks ke beech me hone chahiye';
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
      setFormError('Marks 0 se Total Marks ke beech me hone chahiye');
      return;
    }

    if (entries.length === 0) {
      setFormError('Kam se kam ek student ke marks dalo ya Absent mark karo');
      return;
    }

    setIsSaving(true);
    try {
      await saveMarks(selectedExam._id, { entries });
      setSuccessMsg('Marks save ho gaye');
      await loadExamData();
    } catch (err) {
      setFormError(err.message || 'Marks save karne me error aaya');
    } finally {
      setIsSaving(false);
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
              Class Select Karein
            </label>
            <div className="relative">
              <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="marks-class-select"
                value={selectedClass}
                onChange={(e) => handleClassChange(e.target.value)}
                className={SELECT_CLASS}
              >
                <option value="">Sab Classes</option>
                {CLASS_OPTIONS.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="marks-exam-select" className={LABEL_CLASS}>
              Exam Select Karein <span className="text-red-600">*</span>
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
                <option value="">-- Exam chunein --</option>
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
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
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
        ) : null}
      </div>

      {/* Fetch Error with Retry */}
      {fetchError ? (
        <div className="bg-red-50 border border-red-200 rounded-[16px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700">{fetchError}</p>
              <p className="text-xs text-red-600 mt-0.5">Server chal raha hai? Check karo</p>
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
          <span>Published Exam me Marks nahi dal sakte</span>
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
          Data load ho raha hai...
        </div>
      ) : !selectedExam ? (
        <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <ClipboardListIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Koi Exam select nahi hai</h3>
          <p className="text-sm text-slate-500 mt-1">
            Upar se Class aur Exam chunein taaki students ke marks dal sakein
          </p>
          <button
            type="button"
            onClick={loadExams}
            className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            Exams Refresh Karein
          </button>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {selectedExam.className} me koi Student nahi mila
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Pehle Student Admission karein ya dusra Exam chunein
          </p>
          <button
            type="button"
            onClick={loadExamData}
            className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            List Refresh Karein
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
                  onMarksChange={handleMarksChange}
                  onAbsentChange={handleAbsentChange}
                />
              );
            })}
          </div>

          <div className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              Sabhi students ke entered marks ek saath save honge.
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
    </div>
  );
}
