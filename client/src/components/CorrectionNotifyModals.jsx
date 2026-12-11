import React, { useEffect, useState } from 'react';
import LedgerRow from './LedgerRow';
import { MESSAGES } from '../constants/messages';
import {
  AlertCircleIcon,
  BellIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  UsersIcon,
} from './Icons';

function CloseIcon({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
import {
  correctHomework,
  correctNotice,
  getCorrectionHistory,
  getHomework,
  getNotices,
} from '../services/dashboardService';
import { getNotifyStudents, notifyHomework, notifyNotice } from '../services/notificationService';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export function CorrectionModal({
  isOpen,
  onClose,
  initialType = 'Notice',
  initialItem = null,
  notices = [],
  homeworks = [],
  onSuccess,
}) {
  const [itemType, setItemType] = useState(initialType);
  const [noticeList, setNoticeList] = useState(notices);
  const [homeworkList, setHomeworkList] = useState(homeworks);
  const [selectedId, setSelectedId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [reason, setReason] = useState('');
  const [correctedBy, setCorrectedBy] = useState('Admin');
  const [reasonError, setReasonError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setItemType(initialType);
    setReason('');
    setReasonError('');
    setSubmitError('');
    setCorrectedBy('Admin');

    if (initialItem) {
      setSelectedId(initialItem._id || '');
      setTitle(initialItem.title || '');
      setContent(
        initialType === 'Homework'
          ? initialItem.description || ''
          : initialItem.message || ''
      );
    } else {
      setSelectedId('');
      setTitle('');
      setContent('');
    }
  }, [isOpen, initialType, initialItem]);

  useEffect(() => {
    if (!isOpen) return;
    if (notices && notices.length > 0) {
      setNoticeList(notices);
    } else {
      getNotices()
        .then((res) => setNoticeList(Array.isArray(res?.data) ? res.data : []))
        .catch(() => {});
    }
    if (homeworks && homeworks.length > 0) {
      setHomeworkList(homeworks);
    } else {
      getHomework()
        .then((res) => setHomeworkList(Array.isArray(res?.data) ? res.data : []))
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const activeItems = itemType === 'Homework' ? homeworkList : noticeList;

  function handleTypeChange(nextType) {
    setItemType(nextType);
    setSelectedId('');
    setTitle('');
    setContent('');
    setReasonError('');
    setSubmitError('');
  }

  function handleSelectOriginal(id) {
    setSelectedId(id);
    const found = activeItems.find((item) => item._id === id);
    if (found) {
      setTitle(found.title || '');
      setContent(
        itemType === 'Homework' ? found.description || '' : found.message || ''
      );
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setReasonError('');
    setSubmitError('');

    if (!selectedId) {
      setSubmitError(MESSAGES.CORRECTION_SELECT_ORIGINAL);
      return;
    }

    if (!reason.trim()) {
      setReasonError(MESSAGES.CORRECTION_REASON_REQUIRED);
      return;
    }

    setSaving(true);
    try {
      const payload =
        itemType === 'Homework'
          ? {
              refId: selectedId,
              title: title.trim(),
              description: content.trim(),
              reason: reason.trim(),
              correctedBy: correctedBy.trim() || 'Admin',
            }
          : {
              refId: selectedId,
              title: title.trim(),
              message: content.trim(),
              reason: reason.trim(),
              correctedBy: correctedBy.trim() || 'Admin',
            };

      const res =
        itemType === 'Homework'
          ? await correctHomework(payload)
          : await correctNotice(payload);

      if (onSuccess) {
        onSuccess(res);
      }
      onClose();
    } catch (err) {
      const msg = err.message || MESSAGES.CORRECTION_SAVE_ERROR;
      if (msg.toLowerCase().includes('reason')) {
        setReasonError(msg);
      } else {
        setSubmitError(msg);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="correction-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <ClipboardListIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 id="correction-modal-title" className="text-lg font-semibold text-slate-900">
                Correction Form
              </h2>
              <p className="text-xs text-slate-500">
                {MESSAGES.CORRECTION_NOTICE_INFO}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>
                Type <span className="text-red-600">*</span>
              </label>
              <select
                value={itemType}
                onChange={(e) => handleTypeChange(e.target.value)}
                className={INPUT_CLASS}
                data-testid="correction-type-select"
              >
                <option value="Notice">Notice</option>
                <option value="Homework">Homework</option>
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Original {itemType} <span className="text-red-600">*</span>
              </label>
              <select
                value={selectedId}
                onChange={(e) => handleSelectOriginal(e.target.value)}
                className={INPUT_CLASS}
                data-testid="correction-original-select"
              >
                <option value="">-- Select {itemType} --</option>
                {activeItems.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.title} ({item.className || 'All'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>New Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={MESSAGES.UPDATED_TITLE_PLACEHOLDER}
              className={INPUT_CLASS}
              data-testid="correction-title-input"
            />
          </div>

          <div>
            <label className={LABEL_CLASS}>
              {itemType === 'Homework' ? 'New Description' : 'New Message'}
            </label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                itemType === 'Homework'
                  ? MESSAGES.UPDATED_HOMEWORK_PLACEHOLDER
                  : MESSAGES.UPDATED_NOTICE_PLACEHOLDER
              }
              className="w-full rounded-[10px] border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              data-testid="correction-content-input"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLASS}>
                Correction Reason <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (reasonError) setReasonError('');
                }}
                placeholder={MESSAGES.INCORRECT_TIME_PLACEHOLDER}
                className={INPUT_CLASS}
                data-testid="correction-reason-input"
              />
              {reasonError ? (
                <p className="text-xs text-red-600 mt-1" data-testid="correction-reason-error">
                  {reasonError}
                </p>
              ) : null}
            </div>

            <div>
              <label className={LABEL_CLASS}>Corrected By</label>
              <input
                type="text"
                value={correctedBy}
                onChange={(e) => setCorrectedBy(e.target.value)}
                placeholder="Admin"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {submitError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600 flex items-center gap-2">
              <AlertCircleIcon className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              data-testid="correction-submit-btn"
              className="h-[44px] px-5 rounded-[10px] bg-orange-500 hover:bg-orange-600 text-sm font-semibold text-white cursor-pointer transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Correction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function NotifyModal({ isOpen, onClose, itemType = 'Notice', item = null, onSuccess }) {
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [sendingSingle, setSendingSingle] = useState(false);
  const [sendingBulk, setSendingBulk] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!isOpen || !item) return;
    setError('');
    setSuccessMsg('');
    setSelectedStudentId('');
    setLoadingStudents(true);

    const classParam =
      item.className && item.className.toLowerCase() !== 'all' ? item.className : '';

    getNotifyStudents({ className: classParam })
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        setStudents(list);
        if (list.length > 0) {
          setSelectedStudentId(list[0]._id);
        }
      })
      .catch((err) => {
        setError(err.message || MESSAGES.STUDENTS_LOAD_FAILED);
      })
      .finally(() => {
        setLoadingStudents(false);
      });
  }, [isOpen, item]);

  if (!isOpen || !item) return null;

  async function handleSingleNotify() {
    if (!selectedStudentId) {
      setError(MESSAGES.SELECT_STUDENT_FIRST);
      return;
    }
    setError('');
    setSuccessMsg('');
    setSendingSingle(true);
    try {
      const fn = itemType === 'Homework' ? notifyHomework : notifyNotice;
      const res = await fn(item._id, { studentId: selectedStudentId });
      setSuccessMsg(res.message || 'Notification sent.');
      if (onSuccess) onSuccess(item._id);
    } catch (err) {
      setError(err.message || MESSAGES.NOTIFICATION_SEND_FAILED);
    } finally {
      setSendingSingle(false);
    }
  }

  async function handleBulkNotify() {
    setError('');
    setSuccessMsg('');
    setSendingBulk(true);
    try {
      const fn = itemType === 'Homework' ? notifyHomework : notifyNotice;
      const res = await fn(item._id, { bulk: true });
      setSuccessMsg(res.message || 'Bulk notifications sent.');
      if (onSuccess) onSuccess(item._id);
    } catch (err) {
      setError(err.message || MESSAGES.NOTIFICATION_SEND_FAILED);
    } finally {
      setSendingBulk(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notify-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 w-full max-w-lg p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
              <BellIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 id="notify-modal-title" className="text-lg font-semibold text-slate-900">
                WhatsApp Notification - {itemType}
              </h2>
              <p className="text-xs text-slate-500">
                {item.title} ({item.className || 'All'})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className={LABEL_CLASS}>Select Single Student</label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              disabled={loadingStudents}
              className={INPUT_CLASS}
              data-testid="notify-student-select"
            >
              {loadingStudents ? (
                <option value="">Loading students...</option>
              ) : students.length === 0 ? (
                <option value="">No active students found.</option>
              ) : (
                students.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.student_name} ({st.class_name} - {st.parent_name})
                  </option>
                ))
              )}
            </select>
          </div>

          {error ? (
            <div
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600 flex items-center gap-2"
              data-testid="notify-error"
            >
              <AlertCircleIcon className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {successMsg ? (
            <div
              className="rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700 flex items-center gap-2"
              data-testid="notify-success"
            >
              <CheckCircleIcon className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={sendingSingle || loadingStudents || !selectedStudentId}
              onClick={handleSingleNotify}
              data-testid="single-notify-submit-btn"
              className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-sm font-semibold text-white cursor-pointer transition-colors disabled:opacity-50"
            >
              {sendingSingle ? 'Sending...' : 'Send Single Notify'}
            </button>

            <button
              type="button"
              disabled={sendingBulk || loadingStudents || students.length === 0}
              onClick={handleBulkNotify}
              data-testid="bulk-notify-submit-btn"
              className="h-[44px] px-4 rounded-[10px] border border-blue-700 bg-blue-50 text-blue-700 hover:bg-blue-100 text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 inline-flex items-center gap-2"
            >
              <UsersIcon className="w-4 h-4" />
              <span>{sendingBulk ? 'Sending...' : 'Bulk Notify (Max 50)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CorrectionLedgerModal({ isOpen, onClose, itemType = 'Notice', item = null }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !item) return;
    setLoading(true);
    setError('');
    getCorrectionHistory({ refId: item._id, type: itemType })
      .then((res) => {
        setEntries(Array.isArray(res?.data) ? res.data : []);
      })
      .catch((err) => {
        setError(err.message || MESSAGES.LOAD_FAILED);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, item, itemType]);

  if (!isOpen || !item) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 w-full max-w-4xl max-h-[85vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {itemType} Correction Ledger
            </h2>
            <p className="text-xs text-slate-500">
              Original and all correction audit trail entries
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4">
          {loading ? (
            <p className="text-sm text-slate-500 py-6 text-center">Loading ledger...</p>
          ) : error ? (
            <p className="text-sm text-red-600 py-6 text-center">{error}</p>
          ) : entries.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">{MESSAGES.NO_DATA}</p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Entry Type</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Message / Description</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">By</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <LedgerRow key={entry._id} variant="content" entry={entry} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
