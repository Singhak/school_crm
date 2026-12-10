import React, { useCallback, useEffect, useState } from 'react';
import EnquiryCard from '../components/EnquiryCard';
import ReportCard from '../components/ReportCard';
import SearchBar from '../components/SearchBar';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  RefreshIcon,
  UsersIcon,
} from '../components/Icons';
import AdmissionForm from './AdmissionForm';
import { getEnquiries, updateEnquiryFollowup } from '../services/enquiryService';

const LOST_REASONS = [
  'Fees Zyada',
  'Distance',
  'Seat Nahi',
  'Dusre School Me Gaya',
  'Phone Nahi Utha',
];

const INPUT_CLASS =
  'w-full h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700';

const LABEL_CLASS = 'block text-sm font-medium text-slate-700 mb-1';

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function EnquiryList({ hideHeader = false } = {}) {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [followup, setFollowup] = useState('');
  const [customDate, setCustomDate] = useState('');

  const [activeEnquiry, setActiveEnquiry] = useState(null);
  const [admissionEnquiry, setAdmissionEnquiry] = useState(null);
  const [modalStatus, setModalStatus] = useState('followup');
  const [nextFollowupDate, setNextFollowupDate] = useState('');
  const [followupRemark, setFollowupRemark] = useState('');
  const [lostReason, setLostReason] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const todayStr = getTodayDateString();

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getEnquiries({
        search,
        status,
        followup: customDate || followup,
      });
      setEnquiries(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'Enquiry list lane me error aaya');
      setEnquiries([]);
    } finally {
      setLoading(false);
    }
  }, [search, status, followup, customDate]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  function openFollowupModal(enquiry) {
    setActiveEnquiry(enquiry);
    const currentStatus = String(enquiry.status || 'new').toLowerCase();
    setModalStatus(currentStatus === 'new' ? 'followup' : currentStatus);
    const existingDate = enquiry.next_followup_date || enquiry.followup_date;
    setNextFollowupDate(existingDate ? new Date(existingDate).toISOString().slice(0, 10) : todayStr);
    setFollowupRemark(enquiry.followup_remark || '');
    setLostReason(enquiry.lost_reason || '');
    setFieldErrors({});
    setModalError('');
    setIsSaving(false);
  }

  function closeFollowupModal() {
    if (isSaving) return;
    setActiveEnquiry(null);
    setFieldErrors({});
    setModalError('');
  }

  async function handleFollowupSave(e) {
    e.preventDefault();
    if (isSaving || !activeEnquiry) return;

    const nextFieldErrors = {};
    const trimmedRemark = followupRemark.trim();
    if (!trimmedRemark) {
      nextFieldErrors.remark = 'Follow-up Remark chahiye';
    }

    const isLostOrRejected = modalStatus === 'lost' || modalStatus === 'rejected';
    if (isLostOrRejected && !lostReason.trim()) {
      nextFieldErrors.lostReason = 'Lost Reason chahiye';
    }

    if (nextFollowupDate && nextFollowupDate < todayStr) {
      nextFieldErrors.nextFollowupDate = 'Follow-up Date aaj se pehle ki nahi ho sakti';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setFieldErrors({});
    setModalError('');
    setIsSaving(true);

    try {
      await updateEnquiryFollowup(activeEnquiry._id || activeEnquiry.id, {
        status: modalStatus,
        followup_remark: trimmedRemark,
        next_followup_date: nextFollowupDate || undefined,
        lost_reason: isLostOrRejected ? lostReason.trim() : undefined,
      });
      setActiveEnquiry(null);
      await loadEnquiries();
    } catch (err) {
      setModalError(err.message || 'Follow-up save karne me error aaya');
    } finally {
      setIsSaving(false);
    }
  }

  function openAdmissionForm(enquiry) {
    setSuccessMessage('');
    setAdmissionEnquiry(enquiry);
  }

  async function handleAdmissionSuccess(data) {
    const admissionNo = data && data.admission ? data.admission.admission_no : '';
    setAdmissionEnquiry(null);
    setSuccessMessage(
      admissionNo
        ? `Admission save ho gaya (${admissionNo})`
        : 'Admission save ho gaya'
    );
    await loadEnquiries();
  }

  const showLostReason = modalStatus === 'lost' || modalStatus === 'rejected';

  const totalCount = enquiries.length;
  const newCount = enquiries.filter(
    (item) => String(item.status || 'new').toLowerCase() === 'new'
  ).length;
  const followupCount = enquiries.filter((item) =>
    ['followup', 'visited'].includes(String(item.status || '').toLowerCase())
  ).length;
  const admittedCount = enquiries.filter(
    (item) => String(item.status || '').toLowerCase() === 'admitted'
  ).length;

  function handleResetFilters() {
    setSearch('');
    setStatus('');
    setFollowup('');
    setCustomDate('');
  }

  return (
    <div className={hideHeader ? 'text-slate-900' : 'min-h-screen bg-slate-50 text-slate-900'}>
      {!hideHeader ? (
        <header className="bg-white border-b border-slate-200 h-16 flex items-center px-4 md:px-6">
          <div className="w-full max-w-[1200px] mx-auto flex items-center justify-between">
            <h1 className="text-2xl font-bold text-slate-900">Enquiry List &amp; Follow-up</h1>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              Admissions
            </span>
          </div>
        </header>
      ) : null}

      <main className={hideHeader ? '' : 'max-w-[1200px] mx-auto p-4 md:p-6'}>
        <section
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-5"
          aria-label="Enquiry Stats"
        >
          <ReportCard label="Total Enquiries" value={totalCount} Icon={ClipboardListIcon} />
          <ReportCard label="New" value={newCount} Icon={UsersIcon} />
          <ReportCard label="Follow-up" value={followupCount} Icon={AlertCircleIcon} />
          <ReportCard label="Admitted" value={admittedCount} Icon={CheckCircleIcon} />
        </section>

        <SearchBar
          search={search}
          onSearchChange={setSearch}
          status={status}
          onStatusChange={setStatus}
          followup={followup}
          onFollowupChange={setFollowup}
          customDate={customDate}
          onCustomDateChange={setCustomDate}
        />

        {successMessage ? (
          <div
            className="bg-green-100 text-green-800 px-4 py-3 rounded-lg mb-4 text-sm font-medium"
            role="status"
          >
            {successMessage}
          </div>
        ) : null}

        {error ? (
          <div
            className="bg-red-50 border border-red-200 rounded-2xl p-5 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            role="alert"
          >
            <div>
              <p className="text-sm font-semibold text-red-700">{error}</p>
              <p className="text-xs text-red-600 mt-0.5">Server chal raha hai? Check karo</p>
            </div>
            <button
              type="button"
              onClick={loadEnquiries}
              className="h-[44px] px-4 rounded-[10px] bg-white border border-red-200 text-red-700 hover:bg-red-100 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              <RefreshIcon className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : null}

        {loading ? (
          <p className="text-center text-slate-500 py-8 text-sm">Loading enquiries...</p>
        ) : enquiries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm py-12 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto mb-3">
              <ClipboardListIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Koi Enquiry nahi mili</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Filter badlo ya refresh karke dobara check karo.
            </p>
            <button
              type="button"
              onClick={search || status || followup || customDate ? handleResetFilters : loadEnquiries}
              className="mt-4 h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshIcon className="w-4 h-4" />
              <span>
                {search || status || followup || customDate ? 'Reset Filters' : 'Refresh'}
              </span>
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-label="Enquiry List">
            {enquiries.map((enquiry) => (
              <EnquiryCard
                key={enquiry._id || enquiry.id}
                enquiry={enquiry}
                onFollowupClick={openFollowupModal}
                onConvertClick={openAdmissionForm}
              />
            ))}
          </section>
        )}
      </main>

      {admissionEnquiry ? (
        <div
          className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Admission Form"
        >
          <div className="w-full max-w-3xl my-8">
            <AdmissionForm
              enquiry={admissionEnquiry}
              onSuccess={handleAdmissionSuccess}
              onCancel={() => setAdmissionEnquiry(null)}
            />
          </div>
        </div>
      ) : null}

      {activeEnquiry ? (
        <div
          className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="followup-modal-title"
        >
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 id="followup-modal-title" className="text-lg font-semibold text-slate-900">
                Follow-up: {activeEnquiry.student_name}
              </h2>
              <button
                type="button"
                className="text-slate-500 hover:text-slate-700 text-xl leading-none cursor-pointer"
                onClick={closeFollowupModal}
                disabled={isSaving}
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleFollowupSave} className="space-y-4">
              <div>
                <label htmlFor="followup-status" className={LABEL_CLASS}>
                  Status
                </label>
                <select
                  id="followup-status"
                  className={INPUT_CLASS}
                  value={modalStatus}
                  onChange={(e) => setModalStatus(e.target.value)}
                >
                  <option value="followup">Follow-up</option>
                  <option value="visited">Visited</option>
                  <option value="admitted">Admitted</option>
                  <option value="lost">Lost / Rejected</option>
                </select>
              </div>

              {showLostReason ? (
                <div>
                  <label htmlFor="lost-reason" className={LABEL_CLASS}>
                    Lost Reason <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="lost-reason"
                    className={INPUT_CLASS}
                    value={lostReason}
                    onChange={(e) => setLostReason(e.target.value)}
                  >
                    <option value="">Reason chunein</option>
                    {LOST_REASONS.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.lostReason ? (
                    <p className="text-xs text-red-600 mt-1" role="alert">
                      {fieldErrors.lostReason}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label htmlFor="next-followup-date" className={LABEL_CLASS}>
                  Next Follow-up Date
                </label>
                <input
                  id="next-followup-date"
                  type="date"
                  className={INPUT_CLASS}
                  min={todayStr}
                  value={nextFollowupDate}
                  onChange={(e) => setNextFollowupDate(e.target.value)}
                />
                {fieldErrors.nextFollowupDate ? (
                  <p className="text-xs text-red-600 mt-1" role="alert">
                    {fieldErrors.nextFollowupDate}
                  </p>
                ) : null}
              </div>

              <div>
                <label htmlFor="followup-remark" className={LABEL_CLASS}>
                  Follow-up Remark <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="followup-remark"
                  rows={3}
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
                  value={followupRemark}
                  onChange={(e) => setFollowupRemark(e.target.value)}
                  placeholder="Call ya visit ka remark likho"
                />
                {fieldErrors.remark ? (
                  <p className="text-xs text-red-600 mt-1" role="alert">
                    {fieldErrors.remark}
                  </p>
                ) : null}
              </div>

              {modalError ? (
                <p className="text-xs text-red-600" role="alert">
                  {modalError}
                </p>
              ) : null}

              <div className="flex flex-col-reverse md:flex-row md:justify-end gap-3 pt-2">
                <button
                  type="button"
                  className="w-full md:w-auto h-[44px] px-4 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  onClick={closeFollowupModal}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full md:w-auto h-[44px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  disabled={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Save Follow-up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
