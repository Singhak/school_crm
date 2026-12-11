import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ResultNotifyCard from '../components/ResultNotifyCard';
import {
  AlertCircleIcon,
  BellIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  RefreshIcon,
  SearchIcon,
  UsersIcon,
} from '../components/Icons';
import { getExams, getResult } from '../services/examService';
import {
  getResultNotifyHistory,
  sendBulkResultNotify,
  sendResultNotify,
} from '../services/notificationService';

const SELECT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const INPUT_CLASS =
  'w-full h-[44px] rounded-[10px] border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

export default function ResultNotify({ initialExamId = '', onGoToResults }) {
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState(initialExamId || '');
  const [searchTerm, setSearchTerm] = useState('');

  const [students, setStudents] = useState([]);
  const [historyList, setHistoryList] = useState([]);

  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const [sendingMap, setSendingMap] = useState({});
  const [errorMap, setErrorMap] = useState({});

  const [isBulkSending, setIsBulkSending] = useState(false);
  const [bulkSuccess, setBulkSuccess] = useState('');
  const [bulkError, setBulkError] = useState('');

  const publishedExams = useMemo(
    () => exams.filter((ex) => ex.status === 'Published'),
    [exams]
  );

  const loadExams = useCallback(async () => {
    setLoadingExams(true);
    setFetchError('');
    try {
      const res = await getExams();
      const list = Array.isArray(res.data) ? res.data : [];
      setExams(list);

      const pubList = list.filter((ex) => ex.status === 'Published');
      if (initialExamId && pubList.some((ex) => ex._id === initialExamId)) {
        setSelectedExamId(initialExamId);
      } else if (pubList.length > 0 && !pubList.some((ex) => ex._id === selectedExamId)) {
        setSelectedExamId(pubList[0]._id);
      } else if (pubList.length === 0) {
        setSelectedExamId('');
      }
    } catch (err) {
      setFetchError(
        err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo'
      );
    } finally {
      setLoadingExams(false);
    }
  }, [initialExamId, selectedExamId]);

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const loadExamNotifications = useCallback(async () => {
    if (!selectedExamId) {
      setStudents([]);
      setHistoryList([]);
      return;
    }

    setLoadingStudents(true);
    setFetchError('');
    setBulkSuccess('');
    setBulkError('');
    setErrorMap({});
    try {
      const [resultRes, historyRes] = await Promise.all([
        getResult(selectedExamId),
        getResultNotifyHistory(selectedExamId),
      ]);
      const resultData = resultRes.data || {};
      setStudents(Array.isArray(resultData.results) ? resultData.results : []);
      setHistoryList(Array.isArray(historyRes.data) ? historyRes.data : []);
    } catch (err) {
      setFetchError(
        err.message || 'Server se connect nahi ho pa raha. Server chal raha hai? Check karo'
      );
      setStudents([]);
      setHistoryList([]);
    } finally {
      setLoadingStudents(false);
    }
  }, [selectedExamId]);

  useEffect(() => {
    loadExamNotifications();
  }, [loadExamNotifications]);

  const notifiedByStudent = useMemo(() => {
    const map = new Map();
    for (const item of historyList) {
      if (item.status !== 'Sent') continue;
      const sid = String(item.studentId);
      const existing = map.get(sid);
      const sentTime = new Date(item.sentAt || item.created_at || 0).getTime();
      if (!existing || sentTime > existing.time) {
        map.set(sid, { time: sentTime, sentAt: item.sentAt || item.created_at });
      }
    }
    return map;
  }, [historyList]);

  const visibleStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        String(s.studentName || '').toLowerCase().includes(q) ||
        String(s.mobile || '').toLowerCase().includes(q) ||
        String(s.className || '').toLowerCase().includes(q) ||
        String(s.rollNo || '').toLowerCase().includes(q)
    );
  }, [students, searchTerm]);

  const stats = useMemo(() => {
    const totalStudents = students.length;
    let notified = 0;
    for (const s of students) {
      if (notifiedByStudent.has(String(s.studentId))) {
        notified += 1;
      }
    }
    return {
      totalStudents,
      publishedCount: publishedExams.length,
      notified,
      pendingNotify: Math.max(0, totalStudents - notified),
    };
  }, [students, notifiedByStudent, publishedExams.length]);

  async function handleSingleNotify(student) {
    const sid = String(student.studentId);
    setSendingMap((prev) => ({ ...prev, [sid]: true }));
    setErrorMap((prev) => ({ ...prev, [sid]: '' }));
    setBulkSuccess('');
    setBulkError('');

    try {
      const res = await sendResultNotify(selectedExamId, sid);
      if (res && res.data) {
        setHistoryList((prev) => [res.data, ...prev]);
      }
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        [sid]: err.message || 'Notification bhejne me error aaya',
      }));
    } finally {
      setSendingMap((prev) => ({ ...prev, [sid]: false }));
    }
  }

  async function handleBulkNotify() {
    if (!selectedExamId) return;
    const pendingIds = students
      .filter((s) => !notifiedByStudent.has(String(s.studentId)))
      .map((s) => String(s.studentId))
      .slice(0, 50);

    if (pendingIds.length === 0) {
      setBulkError('Sabhi students ko pehle hi notify kiya ja chuka hai');
      setBulkSuccess('');
      return;
    }

    setIsBulkSending(true);
    setBulkError('');
    setBulkSuccess('');

    try {
      const res = await sendBulkResultNotify(selectedExamId, { studentIds: pendingIds });
      const data = res.data || {};
      const newNotifications = Array.isArray(data.notifications) ? data.notifications : [];
      if (newNotifications.length > 0) {
        setHistoryList((prev) => [...newNotifications, ...prev]);
      }
      setBulkSuccess(res.message || `${data.sentCount || 0} parents ko notification bhej diya gaya`);
    } catch (err) {
      setBulkError(err.message || 'Bulk Notification bhejne me error aaya');
    } finally {
      setIsBulkSending(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 4 Stats Cards - V2 Premium */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Total Students</p>
            <p className="text-[28px] font-bold text-slate-900 mt-1 leading-tight">
              {stats.totalStudents}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <UsersIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Published</p>
            <p className="text-[28px] font-bold text-green-600 mt-1 leading-tight">
              {stats.publishedCount}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
            <CheckCircleIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Notified</p>
            <p className="text-[28px] font-bold text-blue-700 mt-1 leading-tight">
              {stats.notified}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <BellIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium text-slate-500">Pending Notify</p>
            <p className="text-[28px] font-bold text-amber-600 mt-1 leading-tight">
              {stats.pendingNotify}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <ClockIcon className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Filter + Bulk Notify Card */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="notify-exam-select" className={LABEL_CLASS}>
              Published Exam
            </label>
            <div className="relative">
              <ClipboardListIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="notify-exam-select"
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className={SELECT_CLASS}
                disabled={loadingExams || publishedExams.length === 0}
              >
                {publishedExams.length === 0 ? (
                  <option value="">Koi Published Exam nahi hai</option>
                ) : (
                  publishedExams.map((ex) => (
                    <option key={ex._id} value={ex._id}>
                      {ex.name} ({ex.className})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="notify-search-input" className={LABEL_CLASS}>
              Search Student
            </label>
            <div className="relative">
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="notify-search-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Naam, Mobile ya Roll No..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex md:justify-end">
            <button
              type="button"
              onClick={handleBulkNotify}
              disabled={isBulkSending || !selectedExamId || stats.pendingNotify === 0}
              className="w-full md:w-auto h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <BellIcon className="w-4 h-4" />
              <span>
                {isBulkSending
                  ? 'Bulk Notify chal raha hai...'
                  : `Bulk Notify (${Math.min(stats.pendingNotify, 50)} / Max 50)`}
              </span>
            </button>
          </div>
        </div>

        {bulkSuccess ? (
          <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm font-medium text-green-700">
            {bulkSuccess}
          </div>
        ) : null}
        {bulkError ? (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700">
            {bulkError}
          </div>
        ) : null}
      </section>

      {/* Error State */}
      {fetchError ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
              <AlertCircleIcon className="w-5 h-5 text-red-600" />
              <span>{fetchError}</span>
            </div>
            <p className="text-xs text-red-600 mt-1">Server chal raha hai? Check karo</p>
          </div>
          <button
            type="button"
            onClick={() => (exams.length === 0 ? loadExams() : loadExamNotifications())}
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      {/* Loading / Empty / List */}
      {!fetchError && (loadingExams || loadingStudents) ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
          <p className="text-sm font-medium text-slate-600">Notification list load ho rahi hai...</p>
        </div>
      ) : !fetchError && publishedExams.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
            <BellIcon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Koi Exam Published nahi hai</h3>
            <p className="text-sm text-slate-500 mt-1">
              Parents ko WhatsApp bhejne ke liye pehle Results page par Exam Publish karein.
            </p>
          </div>
          {typeof onGoToResults === 'function' ? (
            <button
              type="button"
              onClick={onGoToResults}
              className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              Results Page par Jao
            </button>
          ) : null}
        </div>
      ) : !fetchError && visibleStudents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
            <UsersIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Koi Student nahi mila</h3>
          <p className="text-sm text-slate-500">
            {searchTerm.trim()
              ? 'Search ke hisab se koi student nahi mila.'
              : 'Is Published Exam me abhi kisi student ke marks nahi hain.'}
          </p>
        </div>
      ) : !fetchError ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleStudents.map((student) => {
            const sid = String(student.studentId);
            const notifyInfo = notifiedByStudent.get(sid);
            return (
              <ResultNotifyCard
                key={sid}
                student={student}
                isNotified={Boolean(notifyInfo)}
                lastNotificationDate={notifyInfo ? notifyInfo.sentAt : null}
                isSending={Boolean(sendingMap[sid])}
                errorMessage={errorMap[sid] || ''}
                onNotify={handleSingleNotify}
              />
            );
          })}
        </section>
      ) : null}
    </div>
  );
}
