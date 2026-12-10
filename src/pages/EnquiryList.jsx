import React, { useCallback, useEffect, useState } from 'react';
import EnquiryCard from '../components/EnquiryCard';
import SearchBar from '../components/SearchBar';
import { getEnquiries, updateEnquiryFollowup } from '../services/enquiryService';

const LOST_REASONS = [
  'Fees Zyada',
  'Distance',
  'Seat Nahi',
  'Dusre School Me Gaya',
  'Phone Nahi Utha',
];

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function EnquiryList() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [followup, setFollowup] = useState('');
  const [customDate, setCustomDate] = useState('');

  const [activeEnquiry, setActiveEnquiry] = useState(null);
  const [modalStatus, setModalStatus] = useState('followup');
  const [nextFollowupDate, setNextFollowupDate] = useState('');
  const [followupRemark, setFollowupRemark] = useState('');
  const [lostReason, setLostReason] = useState('');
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
    setModalError('');
    setIsSaving(false);
  }

  function closeFollowupModal() {
    if (isSaving) return;
    setActiveEnquiry(null);
    setModalError('');
  }

  async function handleFollowupSave(e) {
    e.preventDefault();
    if (isSaving || !activeEnquiry) return;

    const trimmedRemark = followupRemark.trim();
    if (!trimmedRemark) {
      setModalError('Follow-up Remark chahiye');
      return;
    }

    const isLostOrRejected = modalStatus === 'lost' || modalStatus === 'rejected';
    if (isLostOrRejected && !lostReason.trim()) {
      setModalError('Lost Reason chahiye');
      return;
    }

    if (nextFollowupDate && nextFollowupDate < todayStr) {
      setModalError('Follow-up Date aaj se pehle ki nahi ho sakti');
      return;
    }

    setIsSaving(true);
    setModalError('');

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

  const showLostReason = modalStatus === 'lost' || modalStatus === 'rejected';

  return (
    <main className="enquiry-page">
      <header className="enquiry-page__header">
        <div>
          <h1>Enquiry List &amp; Follow-up</h1>
          <p className="enquiry-page__subtitle">
            Search, filter aur follow-up updates ek jagah
          </p>
        </div>
      </header>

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

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="status-message">Loading enquiries...</p>
      ) : enquiries.length === 0 ? (
        <p className="status-message">Koi enquiry nahi mili.</p>
      ) : (
        <section className="enquiry-grid" aria-label="Enquiry List">
          {enquiries.map((enquiry) => (
            <EnquiryCard
              key={enquiry._id || enquiry.id}
              enquiry={enquiry}
              onFollowupClick={openFollowupModal}
            />
          ))}
        </section>
      )}

      {activeEnquiry ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="followup-modal-title">
          <div className="modal-card">
            <div className="modal-card__header">
              <h2 id="followup-modal-title">
                Follow-up: {activeEnquiry.student_name}
              </h2>
              <button
                type="button"
                className="modal-close"
                onClick={closeFollowupModal}
                disabled={isSaving}
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleFollowupSave} className="modal-form">
              <div className="form-field">
                <label htmlFor="followup-status">Status</label>
                <select
                  id="followup-status"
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
                <div className="form-field">
                  <label htmlFor="lost-reason">Lost Reason *</label>
                  <select
                    id="lost-reason"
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
                </div>
              ) : null}

              <div className="form-field">
                <label htmlFor="next-followup-date">Next Follow-up Date</label>
                <input
                  id="next-followup-date"
                  type="date"
                  min={todayStr}
                  value={nextFollowupDate}
                  onChange={(e) => setNextFollowupDate(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="followup-remark">Follow-up Remark *</label>
                <textarea
                  id="followup-remark"
                  rows={3}
                  value={followupRemark}
                  onChange={(e) => setFollowupRemark(e.target.value)}
                  placeholder="Call ya visit ka remark likhein..."
                />
              </div>

              {modalError ? (
                <p className="alert-error" role="alert">
                  {modalError}
                </p>
              ) : null}

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeFollowupModal}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Save Follow-up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </main>
  );
}
