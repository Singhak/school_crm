import React, { useCallback, useEffect, useState } from 'react';
import StudentCard from '../components/StudentCard';
import { getStudents } from '../services/studentService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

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

  return (
    <div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-5">
        <label htmlFor="student-search" className={LABEL_CLASS}>
          Search Student
        </label>
        <input
          id="student-search"
          type="text"
          className={INPUT_CLASS}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Student naam, Admission No, mobile ya class likho"
        />
      </div>

      {error ? (
        <div className="bg-red-100 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm" role="alert">
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="text-center text-slate-500 py-8 text-sm">Loading students...</p>
      ) : students.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
          <p className="text-slate-500 text-sm mb-3">Koi Student nahi mila</p>
          {onGoToEnquiries ? (
            <button
              type="button"
              className="w-full md:w-auto h-[44px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer transition-colors"
              onClick={onGoToEnquiries}
            >
              Enquiry List Dekho
            </button>
          ) : null}
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Student List">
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
