import React, { useCallback, useEffect, useState } from 'react';
import { getAssigns } from '../services/teacherService';
import { getStudents } from '../services/studentService';
import { MESSAGES } from '../constants/messages';

export default function TeacherMyClasses() {
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadAssignedClasses = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await getAssigns();
      const assigns = Array.isArray(res && res.data) ? res.data : [];
      const classMap = new Map();
      for (const item of assigns) {
        const name = String(item.className || '').trim();
        if (!name) continue;
        if (!classMap.has(name)) {
          classMap.set(name, new Set());
        }
        if (item.subject) {
          classMap.get(name).add(String(item.subject).trim());
        }
      }
      const list = Array.from(classMap.entries()).map(([className, subjects]) => ({
        className,
        subjects: Array.from(subjects),
      }));
      setClasses(list);

      const urlClass =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('class') || ''
          : '';
      if (urlClass) {
        const matched = list.find(
          (c) => c.className.toLowerCase() === urlClass.trim().toLowerCase()
        );
        if (!matched) {
          setErrorMsg(MESSAGES.TEACHER_CLASS_SCOPE_ERROR);
          setSelectedClass('');
        } else {
          setSelectedClass(matched.className);
        }
      } else if (list.length > 0) {
        setSelectedClass(list[0].className);
      }
    } catch (err) {
      setErrorMsg((err && err.message) || MESSAGES.LOAD_FAILED);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssignedClasses();
  }, [loadAssignedClasses]);

  useEffect(() => {
    if (!selectedClass) {
      setStudents([]);
      return;
    }
    let cancelled = false;
    setStudentsLoading(true);
    setErrorMsg('');
    getStudents({ class_name: selectedClass, status: 'active' })
      .then((res) => {
        if (cancelled) return;
        setStudents(Array.isArray(res && res.data) ? res.data : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setStudents([]);
        setErrorMsg((err && err.message) || MESSAGES.TEACHER_CLASS_SCOPE_ERROR);
      })
      .finally(() => {
        if (!cancelled) setStudentsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedClass]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Classes</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          View your assigned classes and enrolled students (Name and Roll Number only).
        </p>
      </div>

      {errorMsg ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      ) : null}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
          Loading assigned classes...
        </div>
      ) : classes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
          No classes have been assigned to you yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
            <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide px-2">
              Assigned Classes
            </h2>
            {classes.map((item) => {
              const active = item.className === selectedClass;
              return (
                <button
                  key={item.className}
                  type="button"
                  onClick={() => setSelectedClass(item.className)}
                  className={`w-full text-left px-3.5 py-3 rounded-xl border transition ${
                    active
                      ? 'bg-blue-50 border-blue-300 text-blue-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="font-semibold text-sm">{item.className}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.subjects.length > 0 ? item.subjects.join(', ') : 'Assigned'}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {selectedClass ? `${selectedClass} Students` : 'Students'}
              </h2>
              <span className="text-xs font-medium text-slate-500">
                {students.length} students
              </span>
            </div>

            {studentsLoading ? (
              <p className="text-sm text-slate-500 py-6">Loading students...</p>
            ) : students.length === 0 ? (
              <p className="text-sm text-slate-500 py-6">No students found in this class.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 px-3">Roll No</th>
                      <th className="py-2.5 px-3">Student Name</th>
                      <th className="py-2.5 px-3">Class</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {students.map((stu) => (
                      <tr key={stu._id || stu.admission_no}>
                        <td className="py-2.5 px-3 font-medium text-slate-700">
                          {stu.roll_no || '-'}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {stu.student_name}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {stu.class_name}
                          {stu.section ? ` - ${stu.section}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
