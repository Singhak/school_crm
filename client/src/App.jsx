import React, { useState } from 'react';
import EnquiryList from './pages/EnquiryList';
import StudentList from './pages/StudentList';

export default function App() {
  const [activeTab, setActiveTab] = useState('enquiries');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 h-16 flex items-center px-4 md:px-6">
        <div className="w-full max-w-[1200px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">School CRM</h1>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              Admissions
            </span>
          </div>

          <nav className="flex items-center gap-2" aria-label="Primary Navigation">
            <button
              type="button"
              className={`h-[44px] px-4 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                activeTab === 'enquiries'
                  ? 'bg-blue-700 hover:bg-blue-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              onClick={() => setActiveTab('enquiries')}
            >
              Enquiry List
            </button>
            <button
              type="button"
              className={`h-[44px] px-4 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                activeTab === 'students'
                  ? 'bg-blue-700 hover:bg-blue-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              onClick={() => setActiveTab('students')}
            >
              Student List
            </button>
          </nav>
        </div>
      </header>

      <div className="max-w-[1200px] mx-auto p-4 md:p-6">
        {activeTab === 'enquiries' ? (
          <EnquiryList hideHeader />
        ) : (
          <StudentList onGoToEnquiries={() => setActiveTab('enquiries')} />
        )}
      </div>
    </div>
  );
}
