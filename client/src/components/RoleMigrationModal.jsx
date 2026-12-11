import React, { useState } from 'react';
import { migrateRole } from '../services/authService';
import { CheckCircleIcon, LayersIcon, WalletIcon } from './Icons';

export default function RoleMigrationModal({ user, onMigrated }) {
  const [selectedRole, setSelectedRole] = useState('Owner');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleConfirm() {
    setSubmitting(true);
    setErrorMessage('');
    try {
      const res = await migrateRole({
        userId: user && user.id,
        targetRole: selectedRole,
      });
      const data = (res && res.data) || {};
      if (typeof window !== 'undefined') {
        if (data.token) {
          window.localStorage.setItem('token', data.token);
        }
        if (data.refreshToken) {
          window.localStorage.setItem('refreshToken', data.refreshToken);
        }
        if (data.user) {
          window.localStorage.setItem('user', JSON.stringify(data.user));
        }
      }
      if (onMigrated) {
        onMigrated(data);
      } else if (typeof window !== 'undefined') {
        window.location.replace(
          data.redirectTo || (selectedRole === 'Owner' ? '/owner-dashboard' : '/principal-dashboard')
        );
      }
    } catch (err) {
      setErrorMessage((err && err.message) || 'Unable to update role. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-migration-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl p-6 space-y-5">
        <div>
          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#1E40AF] dark:bg-blue-950 dark:text-blue-300">
            One-Time Role Update
          </span>
          <h2
            id="role-migration-title"
            className="text-xl font-bold text-[var(--text-primary)] mt-2"
          >
            Select Your Primary Role
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            School Admin has been separated into Owner and Principal roles. Choose your role to
            continue. Your existing school data will remain intact.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSelectedRole('Owner')}
            className={`p-4 rounded-xl border text-left transition-all ${
              selectedRole === 'Owner'
                ? 'border-[#1E40AF] bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-[#1E40AF]/20'
                : 'border-[var(--border-color)] hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-full bg-blue-100 text-[#1E40AF] flex items-center justify-center">
                <WalletIcon className="w-4 h-4" />
              </div>
              {selectedRole === 'Owner' ? (
                <CheckCircleIcon className="w-5 h-5 text-[#1E40AF]" />
              ) : null}
            </div>
            <p className="font-semibold text-sm text-[var(--text-primary)]">Owner</p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Fees reports, pending dues, discount approvals, and school overview.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedRole('Principal')}
            className={`p-4 rounded-xl border text-left transition-all ${
              selectedRole === 'Principal'
                ? 'border-[#1E40AF] bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-[#1E40AF]/20'
                : 'border-[var(--border-color)] hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-full bg-green-100 text-[#16A34A] flex items-center justify-center">
                <LayersIcon className="w-4 h-4" />
              </div>
              {selectedRole === 'Principal' ? (
                <CheckCircleIcon className="w-5 h-5 text-[#1E40AF]" />
              ) : null}
            </div>
            <p className="font-semibold text-sm text-[var(--text-primary)]">Principal</p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Attendance, leave approvals, exam setup, notices, and classes.
            </p>
          </button>
        </div>

        {errorMessage ? (
          <p className="text-xs font-medium text-[#DC2626]">{errorMessage}</p>
        ) : null}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="w-full sm:w-auto px-6 h-11 rounded-[10px] bg-[#1E40AF] text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Updating...' : `Continue as ${selectedRole}`}
          </button>
        </div>
      </div>
    </div>
  );
}
