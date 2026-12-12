import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Toast from '../components/Toast';
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircleIcon,
  EditIcon,
  FilterIcon,
  LayoutGridIcon,
  ListIcon,
  PlusIcon,
  RefreshIcon,
  ShieldIcon,
  XCircleIcon,
} from '../components/Icons';
import {
  assignTeacher,
  deleteAssign,
  getTeachers,
  getTimetable,
  updateAssign,
} from '../services/teacherService';
import {
  getUsers,
  removeUserExtraRole,
  updateUserExtraRoles,
} from '../services/authService';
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

const DAY_OPTIONS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PERIOD_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8];

const INPUT_CLASS =
  'w-full h-[42px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const INPUT_WITH_ICON_CLASS =
  'w-full h-[42px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function getCurrentUserPermissions() {
  try {
    const raw = window.localStorage.getItem('user');
    const u = raw ? JSON.parse(raw) : null;
    const primary = String((u && u.role) || '').toLowerCase();
    const extras = Array.isArray(u && u.extraRoles)
      ? u.extraRoles.map((r) => String(r || '').toLowerCase())
      : [];
    const all = new Set([primary, ...extras].filter(Boolean));
    const canManage =
      all.has('admin') ||
      all.has('principal') ||
      all.has('schooladmin') ||
      all.has('timetablemanager');
    const canGrant =
      all.has('admin') ||
      all.has('principal') ||
      all.has('owner') ||
      all.has('schooladmin');
    return { canManage, canGrant };
  } catch {
    return { canManage: false, canGrant: false };
  }
}

export default function Timetable() {
  const { canManage, canGrant } = useMemo(() => getCurrentUserPermissions(), []);

  const [className, setClassName] = useState('Class 1');
  const [day, setDay] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [rows, setRows] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [toastOpen, setToastOpen] = useState(false);
  const [toastTitle, setToastTitle] = useState('');
  const [toastTone, setToastTone] = useState('info');

  // Quick Slot Add/Edit Modal
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState('');
  const [slotForm, setSlotForm] = useState({
    className: 'Class 1',
    day: 'Monday',
    period: 1,
    subject: '',
    teacherId: '',
  });
  const [slotError, setSlotError] = useState('');
  const [slotSaving, setSlotSaving] = useState(false);

  // Grant Timetable Access Modal (Extra Role: TimetableManager)
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [teacherUsers, setTeacherUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [accessError, setAccessError] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState('');

  const showToast = useCallback((message, tone = 'success') => {
    setToastTitle(message);
    setToastTone(tone);
    setToastOpen(true);
  }, []);

  const loadTimetable = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTimetable({
        className: viewMode === 'grid' && !className ? 'Class 1' : className,
        day: viewMode === 'grid' ? '' : day,
      });
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      if (err && err.status === 401) return;
      showToast(
        (err && err.status && err.status < 500 && err.message) || MESSAGES.SERVER_UNREACHABLE,
        'error'
      );
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [className, day, viewMode, showToast]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  useEffect(() => {
    if (!canManage) return;
    getTeachers({ status: 'Active' })
      .then((res) => {
        setTeachers(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        setTeachers([]);
      });
  }, [canManage]);

  // Lookup map for grid: `${day}::${period}` -> row
  const gridMap = useMemo(() => {
    const map = new Map();
    rows.forEach((r) => {
      map.set(`${r.day}::${Number(r.period)}`, r);
    });
    return map;
  }, [rows]);

  // Selected teacher's subjects for quick chip suggestions
  const selectedTeacherSubjects = useMemo(() => {
    const found = teachers.find((t) => String(t._id || t.id) === String(slotForm.teacherId));
    if (!found || !Array.isArray(found.subjects)) return [];
    return found.subjects;
  }, [teachers, slotForm.teacherId]);

  function openAddSlot(presetDay = 'Monday', presetPeriod = 1) {
    setEditingSlotId('');
    setSlotForm({
      className: className || 'Class 1',
      day: presetDay,
      period: Number(presetPeriod),
      subject: '',
      teacherId: teachers[0] ? String(teachers[0]._id || teachers[0].id) : '',
    });
    setSlotError('');
    setSlotModalOpen(true);
  }

  function openEditSlot(row) {
    setEditingSlotId(String(row._id || row.id));
    setSlotForm({
      className: row.className || className || 'Class 1',
      day: row.day || 'Monday',
      period: Number(row.period || 1),
      subject: row.subject || '',
      teacherId: String(row.teacherId || ''),
    });
    setSlotError('');
    setSlotModalOpen(true);
  }

  async function handleSaveSlot(advanceNext = false) {
    setSlotError('');
    if (!slotForm.className) {
      setSlotError('Please select a class.');
      return;
    }
    if (!slotForm.teacherId) {
      setSlotError('Please select a teacher.');
      return;
    }
    if (!String(slotForm.subject || '').trim()) {
      setSlotError('Please enter a subject.');
      return;
    }

    const payload = {
      className: slotForm.className,
      day: slotForm.day,
      period: Number(slotForm.period),
      subject: String(slotForm.subject).trim(),
      teacherId: slotForm.teacherId,
    };

    setSlotSaving(true);
    try {
      if (editingSlotId) {
        await updateAssign(editingSlotId, payload);
        showToast('Timetable slot updated.', 'success');
      } else {
        await assignTeacher(payload);
        showToast('Timetable slot added.', 'success');
      }

      await loadTimetable();

      if (advanceNext && !editingSlotId) {
        const currentPeriod = Number(slotForm.period);
        const currentDayIdx = DAY_OPTIONS.indexOf(slotForm.day);
        if (currentPeriod < 8) {
          setSlotForm((prev) => ({ ...prev, period: currentPeriod + 1 }));
        } else if (currentDayIdx >= 0 && currentDayIdx + 1 < DAY_OPTIONS.length) {
          setSlotForm((prev) => ({
            ...prev,
            day: DAY_OPTIONS[currentDayIdx + 1],
            period: 1,
          }));
        } else {
          setSlotModalOpen(false);
        }
      } else {
        setSlotModalOpen(false);
      }
    } catch (err) {
      setSlotError((err && err.message) || 'Unable to save timetable slot.');
    } finally {
      setSlotSaving(false);
    }
  }

  async function handleDeleteSlot(id) {
    if (!id) return;
    setSlotSaving(true);
    setSlotError('');
    try {
      await deleteAssign(id);
      showToast('Timetable slot removed.', 'success');
      setSlotModalOpen(false);
      await loadTimetable();
    } catch (err) {
      const msg = (err && err.message) || 'Unable to remove slot.';
      if (slotModalOpen) {
        setSlotError(msg);
      } else {
        showToast(msg, 'error');
      }
    } finally {
      setSlotSaving(false);
    }
  }

  async function openAccessModal() {
    setAccessModalOpen(true);
    setAccessError('');
    setLoadingUsers(true);
    try {
      const res = await getUsers({ role: 'Teacher' });
      const list = Array.isArray(res.data) ? res.data : [];
      setTeacherUsers(list);
    } catch (err) {
      setAccessError((err && err.message) || 'Unable to load teachers.');
    } finally {
      setLoadingUsers(false);
    }
  }

  async function handleToggleTimetableRole(userObj) {
    const uid = String(userObj._id || userObj.id);
    const currentExtras = Array.isArray(userObj.extraRoles) ? userObj.extraRoles : [];
    const hasRole = currentExtras.some((r) => String(r).toLowerCase() === 'timetablemanager');

    setUpdatingUserId(uid);
    setAccessError('');
    try {
      if (hasRole) {
        await removeUserExtraRole(uid, 'TimetableManager');
        showToast(`Removed Timetable access from ${userObj.name}.`, 'success');
      } else {
        const nextExtras = [...currentExtras, 'TimetableManager'];
        await updateUserExtraRoles(uid, nextExtras);
        showToast(`Granted Timetable access to ${userObj.name}.`, 'success');
      }
      const res = await getUsers({ role: 'Teacher' });
      setTeacherUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setAccessError((err && err.message) || 'Unable to update extra role.');
    } finally {
      setUpdatingUserId('');
    }
  }

  const effectiveView = !className ? 'list' : viewMode;

  return (
    <div className="space-y-5">
      <Toast
        open={toastOpen}
        title={toastTitle}
        tone={toastTone}
        onClose={() => setToastOpen(false)}
      />

      {/* Top Controls Bar */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
            <div>
              <label htmlFor="timetable-class" className={LABEL_CLASS}>
                Class
              </label>
              <div className="relative">
                <FilterIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="timetable-class"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className={INPUT_WITH_ICON_CLASS}
                >
                  <option value="">All Classes (List View)</option>
                  {CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {effectiveView === 'list' ? (
              <div>
                <label htmlFor="timetable-day" className={LABEL_CLASS}>
                  Day
                </label>
                <div className="relative">
                  <CalendarIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="timetable-day"
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                    className={INPUT_WITH_ICON_CLASS}
                  >
                    <option value="">All Days</option>
                    {DAY_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="flex items-end">
                <p className="text-xs text-slate-500 pb-2.5">
                  {canManage
                    ? 'Click any empty cell (+ Add) to add a period, or click an existing slot to edit.'
                    : 'Viewing weekly timetable for ' + (className || 'Class 1') + '.'}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Grid vs List Toggle */}
            <div className="inline-flex rounded-[10px] border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                disabled={!className}
                onClick={() => setViewMode('grid')}
                className={`h-[34px] px-3 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                  effectiveView === 'grid'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGridIcon className="w-3.5 h-3.5" />
                <span>Weekly Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`h-[34px] px-3 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  effectiveView === 'list'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ListIcon className="w-3.5 h-3.5" />
                <span>List</span>
              </button>
            </div>

            {canManage ? (
              <button
                type="button"
                onClick={() => openAddSlot('Monday', 1)}
                className="h-[40px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Add Period</span>
              </button>
            ) : null}

            {canGrant ? (
              <button
                type="button"
                onClick={openAccessModal}
                className="h-[40px] px-3.5 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Allow selected teachers to manage the timetable"
              >
                <ShieldIcon className="w-4 h-4 text-blue-700" />
                <span>Timetable Access</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={loadTimetable}
              aria-label="Refresh timetable"
              className="h-[40px] w-[40px] rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center cursor-pointer"
            >
              <RefreshIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Main Timetable Content */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-sm text-slate-500">
          Loading timetable...
        </div>
      ) : effectiveView === 'grid' ? (
        /* Weekly Grid View */
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="py-3 px-3 text-xs font-bold uppercase tracking-wide text-slate-500 w-24">
                    Period
                  </th>
                  {DAY_OPTIONS.map((d) => (
                    <th
                      key={d}
                      className="py-3 px-3 text-xs font-bold uppercase tracking-wide text-slate-600 border-l border-slate-200"
                    >
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {PERIOD_OPTIONS.map((p) => (
                  <tr key={p}>
                    <td className="py-2.5 px-3 text-xs font-bold text-slate-700 bg-slate-50 align-middle">
                      Period {p}
                    </td>
                    {DAY_OPTIONS.map((d) => {
                      const slot = gridMap.get(`${d}::${p}`);
                      return (
                        <td
                          key={d}
                          className="p-2 border-l border-slate-200 align-top min-w-[120px]"
                        >
                          {slot ? (
                            <div
                              onClick={() => (canManage ? openEditSlot(slot) : null)}
                              className={`rounded-xl border border-blue-200 bg-blue-50 p-2.5 transition-colors ${
                                canManage
                                  ? 'cursor-pointer hover:border-blue-400'
                                  : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <span className="text-xs font-bold text-blue-800 leading-snug">
                                  {slot.subject}
                                </span>
                                {canManage ? (
                                  <EditIcon className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5" />
                                ) : null}
                              </div>
                              <p className="text-[11px] font-medium text-slate-600 mt-1 truncate">
                                {slot.teacherName || 'Teacher'}
                              </p>
                            </div>
                          ) : canManage ? (
                            <button
                              type="button"
                              onClick={() => openAddSlot(d, p)}
                              className="w-full h-[54px] rounded-xl border border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50 text-xs font-medium text-slate-400 hover:text-blue-700 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                            >
                              <PlusIcon className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </button>
                          ) : (
                            <div className="h-[54px] flex items-center justify-center text-xs text-slate-300">
                              —
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : rows.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Timetable Found</h3>
          <p className="text-sm text-slate-500">
            No teacher is assigned for the selected class or day yet.
          </p>
          {canManage ? (
            <button
              type="button"
              onClick={() => openAddSlot(day || 'Monday', 1)}
              className="h-[42px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <PlusIcon className="w-4 h-4" />
              <span>Add First Period</span>
            </button>
          ) : null}
        </div>
      ) : (
        /* List View */
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Class
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Day
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Period
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Subject
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Teacher
                  </th>
                  {canManage ? (
                    <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wide text-slate-500 text-right">
                      Actions
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const id = row._id || row.id;
                  return (
                    <tr key={id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 text-sm font-semibold text-slate-900">
                        {row.className}
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-700">{row.day}</td>
                      <td className="py-3 px-4 text-sm text-slate-700">
                        Period {row.period}
                      </td>
                      <td className="py-3 px-4 text-sm font-medium text-blue-700">
                        {row.subject}
                      </td>
                      <td className="py-3 px-4 text-sm text-slate-700">
                        {row.teacherName}
                      </td>
                      {canManage ? (
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => openEditSlot(row)}
                            className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-700 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSlot(id)}
                            className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 cursor-pointer"
                          >
                            Remove
                          </button>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Quick Add / Edit Timetable Slot Modal */}
      {slotModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingSlotId ? 'Edit Timetable Slot' : 'Add Timetable Slot'}
              </h2>
              <button
                type="button"
                onClick={() => setSlotModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <XCircleIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              {slotError ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs font-medium text-red-700 flex items-center gap-2">
                  <AlertCircleIcon className="w-4 h-4 shrink-0" />
                  <span>{slotError}</span>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Class</label>
                  <select
                    value={slotForm.className}
                    onChange={(e) =>
                      setSlotForm((prev) => ({ ...prev, className: e.target.value }))
                    }
                    className={INPUT_CLASS}
                  >
                    {CLASS_OPTIONS.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Day</label>
                  <select
                    value={slotForm.day}
                    onChange={(e) =>
                      setSlotForm((prev) => ({ ...prev, day: e.target.value }))
                    }
                    className={INPUT_CLASS}
                  >
                    {DAY_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>Period</label>
                  <select
                    value={slotForm.period}
                    onChange={(e) =>
                      setSlotForm((prev) => ({ ...prev, period: Number(e.target.value) }))
                    }
                    className={INPUT_CLASS}
                  >
                    {PERIOD_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        Period {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>Teacher</label>
                <select
                  value={slotForm.teacherId}
                  onChange={(e) =>
                    setSlotForm((prev) => ({ ...prev, teacherId: e.target.value }))
                  }
                  className={INPUT_CLASS}
                >
                  <option value="">-- Select Teacher --</option>
                  {teachers.map((t) => {
                    const tid = String(t._id || t.id);
                    return (
                      <option key={tid} value={tid}>
                        {t.name}
                        {Array.isArray(t.subjects) && t.subjects.length > 0
                          ? ` (${t.subjects.join(', ')})`
                          : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Subject</label>
                <input
                  type="text"
                  value={slotForm.subject}
                  onChange={(e) =>
                    setSlotForm((prev) => ({ ...prev, subject: e.target.value }))
                  }
                  placeholder="e.g. Maths, Science, English"
                  className={INPUT_CLASS}
                />
                {selectedTeacherSubjects.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedTeacherSubjects.map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() =>
                          setSlotForm((prev) => ({ ...prev, subject: sub }))
                        }
                        className="px-2.5 py-1 rounded-full border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[11px] font-semibold text-blue-700 cursor-pointer"
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              {editingSlotId ? (
                <button
                  type="button"
                  disabled={slotSaving}
                  onClick={() => handleDeleteSlot(editingSlotId)}
                  className="h-[38px] px-3 rounded-[10px] border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 cursor-pointer disabled:opacity-50"
                >
                  Remove Slot
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSlotModalOpen(false)}
                  className="h-[38px] px-3.5 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-100 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={slotSaving}
                  onClick={() => handleSaveSlot(false)}
                  className="h-[38px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {slotSaving ? 'Saving...' : 'Save'}
                </button>
                {!editingSlotId ? (
                  <button
                    type="button"
                    disabled={slotSaving}
                    onClick={() => handleSaveSlot(true)}
                    className="h-[38px] px-4 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Save & Next →
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Grant Timetable Access Modal (Assign Extra Role: TimetableManager) */}
      {accessModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Timetable Access (Teacher Extra Role)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Grant or revoke the <strong>TimetableManager</strong> extra role so selected teachers can create and update the timetable.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccessModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <XCircleIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3">
              {accessError ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs font-medium text-red-700 flex items-center gap-2">
                  <AlertCircleIcon className="w-4 h-4 shrink-0" />
                  <span>{accessError}</span>
                </div>
              ) : null}

              {loadingUsers ? (
                <p className="text-sm text-slate-500 text-center py-6">Loading teachers...</p>
              ) : teacherUsers.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  No Teacher login accounts found.
                </p>
              ) : (
                teacherUsers.map((u) => {
                  const uid = String(u._id || u.id);
                  const extras = Array.isArray(u.extraRoles) ? u.extraRoles : [];
                  const hasRole = extras.some(
                    (r) => String(r).toLowerCase() === 'timetablemanager'
                  );
                  const busy = updatingUserId === uid;

                  return (
                    <div
                      key={uid}
                      className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {u.name}
                          </p>
                          {hasRole ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-100 text-green-800">
                              <CheckCircleIcon className="w-3 h-3" />
                              Timetable Access
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Mobile: {u.mobile}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleTimetableRole(u)}
                        className={`h-[36px] px-3.5 rounded-[10px] text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50 transition-colors ${
                          hasRole
                            ? 'border border-red-200 bg-red-50 hover:bg-red-100 text-red-700'
                            : 'bg-blue-700 hover:bg-blue-800 text-white'
                        }`}
                      >
                        {busy
                          ? 'Updating...'
                          : hasRole
                          ? 'Revoke Access'
                          : 'Grant Access'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setAccessModalOpen(false)}
                className="h-[38px] px-4 rounded-[10px] border border-slate-200 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
