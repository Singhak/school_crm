import React, { useCallback, useEffect, useState } from 'react';
import DueCard from '../components/DueCard';
import { getDueFees } from '../services/feeService';
import { sendBulkFeeReminder, sendFeeReminder } from '../services/notificationService';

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

const INPUT_CLASS =
  'w-full h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export default function FeeDueList() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [dueList, setDueList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState('');

  const [sendingMap, setSendingMap] = useState({});
  const [successMap, setSuccessMap] = useState({});
  const [errorMap, setErrorMap] = useState({});

  const [isBulkSending, setIsBulkSending] = useState(false);
  const [bulkSuccess, setBulkSuccess] = useState('');
  const [bulkError, setBulkError] = useState('');

  const loadDueList = useCallback(async ({ search = '', className = '' } = {}) => {
    setLoading(true);
    setListError('');
    try {
      const res = await getDueFees({ search, className });
      setDueList(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setListError(err.message || 'Due list lane me error aaya');
      setDueList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDueList({ search: '', className: '' });
  }, [loadDueList]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    loadDueList({ search: searchTerm, className: selectedClass });
  }

  function handleClassChange(e) {
    const nextClass = e.target.value;
    setSelectedClass(nextClass);
    loadDueList({ search: searchTerm, className: nextClass });
  }

  async function handleSendReminder(studentId) {
    if (!studentId || sendingMap[studentId]) return;

    setSendingMap((prev) => ({ ...prev, [studentId]: true }));
    setErrorMap((prev) => ({ ...prev, [studentId]: '' }));
    setSuccessMap((prev) => ({ ...prev, [studentId]: '' }));
    setBulkSuccess('');
    setBulkError('');

    try {
      const res = await sendFeeReminder(studentId, { channel: 'WhatsApp' });
      const sentAt = (res && res.data && res.data.sentAt) || new Date().toISOString();

      setSuccessMap((prev) => ({ ...prev, [studentId]: 'Reminder bhej diya' }));
      setDueList((prev) =>
        prev.map((item) =>
          String(item.studentId || item._id) === String(studentId)
            ? { ...item, remindedToday: true, lastReminderDate: sentAt }
            : item
        )
      );
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        [studentId]: err.message || 'Reminder bhejne me error aaya',
      }));
    } finally {
      setSendingMap((prev) => ({ ...prev, [studentId]: false }));
    }
  }

  async function handleBulkReminder() {
    if (isBulkSending || dueList.length === 0) return;

    setIsBulkSending(true);
    setBulkSuccess('');
    setBulkError('');

    try {
      const targetIds = dueList
        .filter((item) => !item.remindedToday)
        .slice(0, 50)
        .map((item) => item.studentId || item._id);

      if (targetIds.length === 0) {
        setBulkError('Aaj sabhi due students ko reminder pehle hi bheja ja chuka hai');
        setIsBulkSending(false);
        return;
      }

      const res = await sendBulkFeeReminder({
        studentIds: targetIds,
        className: selectedClass,
        channel: 'WhatsApp',
      });

      const sentCount = res && res.data ? res.data.sentCount : 0;
      const reminders = (res && res.data && Array.isArray(res.data.reminders) && res.data.reminders) || [];
      const sentIdSet = new Set(reminders.map((r) => String(r.studentId)));

      setBulkSuccess(
        sentCount > 0
          ? `${sentCount} students ko Reminder bhej diya`
          : 'Koi naya reminder nahi bheja gaya'
      );

      if (sentIdSet.size > 0) {
        const nowIso = new Date().toISOString();
        setSuccessMap((prev) => {
          const next = { ...prev };
          sentIdSet.forEach((id) => {
            next[id] = 'Reminder bhej diya';
          });
          return next;
        });
        setDueList((prev) =>
          prev.map((item) => {
            const id = String(item.studentId || item._id);
            return sentIdSet.has(id)
              ? { ...item, remindedToday: true, lastReminderDate: nowIso }
              : item;
          })
        );
      }
    } catch (err) {
      setBulkError(err.message || 'Bulk reminder bhejne me error aaya');
    } finally {
      setIsBulkSending(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Fee Due List &amp; Reminders</h2>
          <p className="text-sm text-slate-500 mt-1">
            Sirf due wale students ki list aur WhatsApp fee reminder
          </p>
        </div>

        <button
          type="button"
          disabled={isBulkSending || loading || dueList.length === 0}
          onClick={handleBulkReminder}
          className="w-full md:w-auto h-[44px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isBulkSending ? 'Bulk Reminder bhej rahe hain...' : 'Bulk Reminder Bhejo (Max 50)'}
        </button>
      </div>

      {bulkSuccess ? (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-600" role="status">
          {bulkSuccess}
        </div>
      ) : null}

      {bulkError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600" role="alert">
          {bulkError}
        </div>
      ) : null}

      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 md:p-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="due-search" className={LABEL_CLASS}>
              Student Search (Naam / Admission No)
            </label>
            <div className="flex gap-2">
              <input
                id="due-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Student ka naam ya Admission No likho"
                className={INPUT_CLASS}
              />
              <button
                type="submit"
                className="h-[44px] px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                Khojo
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="due-class-filter" className={LABEL_CLASS}>
              Class Filter
            </label>
            <select
              id="due-class-filter"
              value={selectedClass}
              onChange={handleClassChange}
              className={INPUT_CLASS}
            >
              <option value="">Sabhi Classes</option>
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>
        </div>

        {listError ? (
          <p className="text-xs font-medium text-red-600 mt-3" role="alert">
            {listError}
          </p>
        ) : null}
      </form>

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-sm text-slate-500">
          Due list load ho rahi hai...
        </div>
      ) : dueList.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-center">
          <p className="text-sm text-slate-500">Koi due wala student nahi mila</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dueList.map((item) => {
            const id = String(item.studentId || item._id);
            return (
              <DueCard
                key={id}
                item={item}
                onSendReminder={handleSendReminder}
                isSending={Boolean(sendingMap[id])}
                successMessage={successMap[id] || ''}
                errorMessage={errorMap[id] || ''}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
