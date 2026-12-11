import React, { useCallback, useEffect, useState } from 'react';
import StatsCard from '../components/StatsCard';
import Pagination from '../components/Pagination';
import Toast from '../components/Toast';
import { BellIcon, ClipboardListIcon, UsersIcon } from '../components/Icons';
import { MESSAGES } from '../constants/messages';
import {
  createSchool,
  getLeads,
  getSchools,
  updateLeadStatus,
} from '../services/authService';

const STATUS_FILTERS = ['All', 'New', 'Contacted', 'Approved', 'Rejected'];

const STATUS_PILL_CLASSES = {
  New: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  Contacted: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  Approved: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  Rejected: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

const INPUT_CLASS =
  'w-full h-[44px] rounded-[8px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--bg-card)] focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)]';

export default function SuperAdminLeads() {
  const [leads, setLeads] = useState([]);
  const [schools, setSchools] = useState([]);
  const [stats, setStats] = useState({ total: 0, New: 0, Contacted: 0, Approved: 0, Rejected: 0 });
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [schoolForm, setSchoolForm] = useState({
    leadId: null,
    name: '',
    principalName: '',
    mobile: '',
    city: '',
    medium: 'English',
    totalStudents: '',
  });
  const [schoolErrors, setSchoolErrors] = useState({});
  const [creatingSchool, setCreatingSchool] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);

  const [toast, setToast] = useState({
    open: false,
    title: '',
    subtitle: '',
    tone: 'error',
    canRetry: false,
  });

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [leadsRes, schoolsRes] = await Promise.all([
        getLeads({ status: statusFilter, search, page, limit }),
        getSchools(),
      ]);
      const leadData = leadsRes && leadsRes.data ? leadsRes.data : {};
      setLeads(Array.isArray(leadData.leads) ? leadData.leads : []);
      if (leadData.stats) {
        setStats(leadData.stats);
      }
      const pg = (leadsRes && leadsRes.pagination) || leadData.pagination;
      setPagination(pg || { total: 0, totalPages: 0 });
      setSchools(Array.isArray(schoolsRes && schoolsRes.data) ? schoolsRes.data : []);
    } catch (err) {
      setToast({
        open: true,
        title: err && err.isNetworkError ? MESSAGES.SERVER_UNREACHABLE : err.message || MESSAGES.LOAD_FAILED,
        subtitle: MESSAGES.SERVER_RETRY_SUBTITLE,
        tone: 'error',
        canRetry: true,
      });
      setPagination({ total: 0, totalPages: 0 });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page, limit]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreateSchoolModal(lead = null) {
    setCreatedResult(null);
    setSchoolErrors({});
    setSchoolForm({
      leadId: lead ? lead._id : null,
      name: lead ? lead.schoolName || '' : '',
      principalName: lead ? lead.principalName || '' : '',
      mobile: lead ? lead.mobile || '' : '',
      city: lead ? lead.city || '' : '',
      medium: 'English',
      totalStudents: lead && lead.studentCount ? String(lead.studentCount) : '',
    });
    setCreateModalOpen(true);
  }

  async function handleStatusChange(leadId, nextStatus) {
    try {
      await updateLeadStatus(leadId, nextStatus);
      setToast({
        open: true,
        title: 'Lead status updated successfully.',
        subtitle: '',
        tone: 'success',
        canRetry: false,
      });
      await loadData();
    } catch (err) {
      setToast({
        open: true,
        title: err && err.isNetworkError ? MESSAGES.SERVER_UNREACHABLE : err.message || MESSAGES.UPDATE_FAILED,
        subtitle: '',
        tone: 'error',
        canRetry: false,
      });
    }
  }

  async function handleCreateSchoolSubmit(e) {
    e.preventDefault();
    if (creatingSchool) return;

    const nextErrors = {};
    if (!schoolForm.name.trim()) {
      nextErrors.name = MESSAGES.DEMO_SCHOOL_NAME_REQUIRED;
    }
    const cleanMobile = schoolForm.mobile.replace(/\D/g, '');
    if (!/^\d{10}$/.test(cleanMobile)) {
      nextErrors.mobile = MESSAGES.MOBILE_INVALID;
    }
    if (Object.keys(nextErrors).length > 0) {
      setSchoolErrors(nextErrors);
      return;
    }

    setCreatingSchool(true);
    try {
      const res = await createSchool({
        leadId: schoolForm.leadId,
        name: schoolForm.name.trim(),
        principalName: schoolForm.principalName.trim(),
        mobile: cleanMobile,
        city: schoolForm.city.trim(),
        medium: schoolForm.medium,
        totalStudents: schoolForm.totalStudents ? Number(schoolForm.totalStudents) : 0,
      });

      const payload = res && res.data ? res.data : {};
      setCreatedResult(payload);
      setToast({
        open: true,
        title: MESSAGES.SCHOOL_CREATED_SUCCESS,
        subtitle: 'Onboarding link is valid for 24 hours.',
        tone: 'success',
        canRetry: false,
      });
      await loadData();
    } catch (err) {
      const msg =
        err && err.code === 'DUPLICATE_MOBILE'
          ? MESSAGES.SCHOOL_DUPLICATE_MOBILE
          : err && err.isNetworkError
            ? MESSAGES.SERVER_UNREACHABLE
            : err.message || MESSAGES.SCHOOL_CREATE_FAILED;
      setToast({
        open: true,
        title: msg,
        subtitle: '',
        tone: 'error',
        canRetry: false,
      });
    } finally {
      setCreatingSchool(false);
    }
  }

  async function copyOnboardingLink(link) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(link);
      }
      setToast({
        open: true,
        title: MESSAGES.ONBOARDING_LINK_COPIED,
        subtitle: '',
        tone: 'success',
        canRetry: false,
      });
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Super Admin Leads &amp; Schools
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Review demo requests, approve leads, and issue 24-hour school onboarding links.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateSchoolModal(null)}
          className="h-[44px] px-5 rounded-[10px] bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer transition-colors self-start sm:self-auto"
        >
          Create School
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          label="Total Leads"
          value={stats.total}
          Icon={ClipboardListIcon}
          accent="blue"
          loading={loading}
        />
        <StatsCard
          label="New Requests"
          value={stats.New}
          Icon={BellIcon}
          accent="amber"
          loading={loading}
        />
        <StatsCard
          label="Approved Leads"
          value={stats.Approved}
          Icon={UsersIcon}
          accent="green"
          loading={loading}
        />
        <StatsCard
          label="Onboarded Schools"
          value={schools.length}
          Icon={UsersIcon}
          accent="blue"
          loading={loading}
        />
      </div>

      {/* Filter Bar */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E40AF] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-color)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by school, principal, or mobile..."
            className="h-[40px] w-full sm:w-64 rounded-[8px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
          />
          {(statusFilter !== 'All' || search) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setSearch('');
              }}
              className="text-xs font-semibold text-[var(--primary)] hover:underline px-2 cursor-pointer shrink-0"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Leads List / Empty State */}
      {loading ? (
        <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
          {MESSAGES.LOADING}
        </div>
      ) : leads.length === 0 ? (
        <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-10 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[var(--bg-surface)] text-[var(--text-muted)] flex items-center justify-center mx-auto mb-3">
            <ClipboardListIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {MESSAGES.LEADS_EMPTY_TITLE}
          </h3>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {MESSAGES.LEADS_EMPTY_TEXT}
          </p>
          <a
            href="/book-demo"
            className="mt-4 inline-flex items-center justify-center h-[44px] px-5 rounded-[10px] bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors"
          >
            {MESSAGES.LEADS_BOOK_DEMO_BTN}
          </a>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-secondary)]">
                  <th className="py-3.5 px-4">School &amp; City</th>
                  <th className="py-3.5 px-4">Principal &amp; Mobile</th>
                  <th className="py-3.5 px-4">Students</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)] text-sm">
                {leads.map((lead) => (
                  <tr
                    key={lead._id}
                    className="hover:bg-[#EFF6FF] dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[var(--text-primary)]">{lead.schoolName}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {lead.city || 'City not specified'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-[var(--text-primary)]">{lead.principalName}</p>
                      <p className="text-xs text-[var(--text-muted)]">{lead.mobile}</p>
                    </td>
                    <td className="py-3.5 px-4 text-[var(--text-primary)]">
                      {lead.studentCount || 0}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                          STATUS_PILL_CLASSES[lead.status] || STATUS_PILL_CLASSES.New
                        }`}
                      >
                        {lead.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {lead.status === 'New' ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(lead._id, 'Contacted')}
                            className="h-9 px-3 rounded-[8px] border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                          >
                            Mark Contacted
                          </button>
                        ) : null}
                        {lead.status !== 'Approved' ? (
                          <button
                            type="button"
                            onClick={() => openCreateSchoolModal(lead)}
                            className="h-9 px-3.5 rounded-[8px] bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                          >
                            Approve &amp; Create School
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-[#16A34A]">
                            School Created
                          </span>
                        )}
                        {lead.status !== 'Approved' && lead.status !== 'Rejected' ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(lead._id, 'Rejected')}
                            className="h-9 px-3 rounded-[8px] border border-[var(--border-color)] text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          >
                            {MESSAGES.BTN_REJECT}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {leads.map((lead) => (
              <div
                key={lead._id}
                className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">{lead.schoolName}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {lead.principalName} &bull; {lead.mobile}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      STATUS_PILL_CLASSES[lead.status] || STATUS_PILL_CLASSES.New
                    }`}
                  >
                    {lead.status}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-secondary)] flex items-center gap-4">
                  <span>City: {lead.city || 'N/A'}</span>
                  <span>Students: {lead.studentCount || 0}</span>
                </div>
                {lead.status !== 'Approved' ? (
                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openCreateSchoolModal(lead)}
                      className="w-full h-[40px] rounded-[10px] bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                    >
                      Approve &amp; Create School
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <Pagination
            page={page}
            limit={limit}
            total={pagination.total}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
            itemLabel="leads"
          />
        </>
      )}

      {/* Create School Modal */}
      {createModalOpen ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-lg w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">Create School</h2>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xl leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            {createdResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[var(--accent-green-bg)] text-[var(--accent-green-text)] text-sm font-medium">
                  {MESSAGES.SCHOOL_CREATED_SUCCESS}
                </div>
                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)] mb-1">
                    24-Hour Onboarding Link
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={createdResult.onboardingLink || ''}
                      className={INPUT_CLASS}
                    />
                    <button
                      type="button"
                      onClick={() => copyOnboardingLink(createdResult.onboardingLink)}
                      className="h-[44px] px-4 rounded-[10px] bg-[#1E40AF] text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="h-[44px] px-5 rounded-[10px] border border-[var(--border-color)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    {MESSAGES.BTN_CLOSE}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateSchoolSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    School Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={schoolForm.name}
                    onChange={(e) => setSchoolForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Enter school name"
                    className={INPUT_CLASS}
                  />
                  {schoolErrors.name ? (
                    <p className="text-xs text-red-600 mt-1">{schoolErrors.name}</p>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      Principal Name
                    </label>
                    <input
                      type="text"
                      value={schoolForm.principalName}
                      onChange={(e) =>
                        setSchoolForm((p) => ({ ...p, principalName: e.target.value }))
                      }
                      placeholder="Principal name"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      Principal Mobile <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={schoolForm.mobile}
                      onChange={(e) => setSchoolForm((p) => ({ ...p, mobile: e.target.value }))}
                      placeholder="10-digit mobile"
                      className={INPUT_CLASS}
                    />
                    {schoolErrors.mobile ? (
                      <p className="text-xs text-red-600 mt-1">{schoolErrors.mobile}</p>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={schoolForm.city}
                      onChange={(e) => setSchoolForm((p) => ({ ...p, city: e.target.value }))}
                      placeholder="City"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      Medium
                    </label>
                    <select
                      value={schoolForm.medium}
                      onChange={(e) => setSchoolForm((p) => ({ ...p, medium: e.target.value }))}
                      className={INPUT_CLASS}
                    >
                      <option value="English">English</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Both">Both</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                      Students Count
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={schoolForm.totalStudents}
                      onChange={(e) =>
                        setSchoolForm((p) => ({ ...p, totalStudents: e.target.value }))
                      }
                      placeholder="0"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="h-[44px] px-4 rounded-[10px] border border-[var(--border-color)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    {MESSAGES.BTN_CANCEL}
                  </button>
                  <button
                    type="submit"
                    disabled={creatingSchool}
                    className="h-[44px] px-5 rounded-[10px] bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {creatingSchool ? MESSAGES.BTN_SAVING : 'Create School'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}

      <Toast
        open={toast.open}
        title={toast.title}
        subtitle={toast.subtitle}
        tone={toast.tone}
        onRetry={toast.canRetry ? loadData : undefined}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
