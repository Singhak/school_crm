import { useEffect, useState } from 'react';
import { getAssigns } from '../services/teacherService';

function getStoredUserRole() {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem('user');
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    return String((parsed && parsed.role) || '').trim().toLowerCase();
  } catch {
    return '';
  }
}

export default function useTeacherAssignedClasses(defaultOptions = []) {
  const isTeacher = getStoredUserRole() === 'teacher';
  const [assignedClasses, setAssignedClasses] = useState([]);

  useEffect(() => {
    if (!isTeacher) return;
    let cancelled = false;
    getAssigns()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res && res.data) ? res.data : [];
        const unique = Array.from(
          new Set(list.map((item) => String(item.className || '').trim()).filter(Boolean))
        );
        setAssignedClasses(unique);
      })
      .catch(() => {
        if (!cancelled) setAssignedClasses([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isTeacher]);

  return {
    isTeacher,
    classOptions: isTeacher ? assignedClasses : defaultOptions,
  };
}
