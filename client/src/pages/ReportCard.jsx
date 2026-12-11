import React, { useCallback, useEffect, useState } from 'react';
import ReportCardView from '../components/ReportCardView';
import { AlertCircleIcon, ClipboardListIcon, RefreshIcon } from '../components/Icons';
import { getReportCard } from '../services/examService';

export default function ReportCard({ examId, studentId, onBack }) {
  const [reportCard, setReportCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReportCard = useCallback(async () => {
    if (!examId || !studentId) {
      setReportCard(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await getReportCard(examId, studentId);
      setReportCard(res.data || null);
    } catch (err) {
      setError(err.message || 'Server chal raha hai? Check karo');
    } finally {
      setLoading(false);
    }
  }, [examId, studentId]);

  useEffect(() => {
    loadReportCard();
  }, [loadReportCard]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
        <p className="text-sm font-medium text-slate-600">Report Card load ho raha hai...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
          <AlertCircleIcon className="w-5 h-5 text-red-600" />
          <span>{error}</span>
        </div>
        <p className="text-xs text-red-600">Server chal raha hai? Check karo</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={loadReportCard}
            className="h-[44px] px-4 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshIcon className="w-4 h-4" />
            <span>Retry</span>
          </button>
          {typeof onBack === 'function' ? (
            <button
              type="button"
              onClick={onBack}
              className="h-[44px] px-4 rounded-[10px] border border-slate-200 bg-white text-slate-700 text-sm font-semibold cursor-pointer"
            >
              Back to Result List
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  if (!reportCard) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
          <ClipboardListIcon className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900">Marks abhi nahi dale gaye</h3>
          <p className="text-sm text-slate-500 mt-1">
            Is student ka report card abhi available nahi hai.
          </p>
        </div>
        {typeof onBack === 'function' ? (
          <button
            type="button"
            onClick={onBack}
            className="h-[44px] px-5 rounded-[10px] bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
          >
            Back to Result List
          </button>
        ) : null}
      </div>
    );
  }

  return <ReportCardView reportCard={reportCard} onBack={onBack} />;
}
