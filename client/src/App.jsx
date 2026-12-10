import React, { useState } from 'react';
import EnquiryList from './pages/EnquiryList';
import StudentDetail from './pages/StudentDetail';
import StudentEdit from './pages/StudentEdit';
import StudentList from './pages/StudentList';
import FeeStructure from './pages/FeeStructure';
import FeeCollect from './pages/FeeCollect';
import FeeDueList from './pages/FeeDueList';
import FeeReport from './pages/FeeReport';

export default function App() {
  const [activeTab, setActiveTab] = useState('enquiries');
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);

  function handleOpenStudentsTab() {
    setActiveTab('students');
    setSelectedStudentId(null);
    setEditingStudent(null);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="print:hidden bg-white border-b border-slate-200 h-16 flex items-center px-4 md:px-6">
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
              onClick={handleOpenStudentsTab}
            >
              Student List
            </button>
            <button
              type="button"
              className={`h-[44px] px-4 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                activeTab === 'fees'
                  ? 'bg-blue-700 hover:bg-blue-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              onClick={() => setActiveTab('fees')}
            >
              Fee Structure
            </button>
            <button
              type="button"
              className={`h-[44px] px-4 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                activeTab === 'fee-collect'
                  ? 'bg-blue-700 hover:bg-blue-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              onClick={() => setActiveTab('fee-collect')}
            >
              Fee Collect
            </button>
            <button
              type="button"
              className={`h-[44px] px-4 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                activeTab === 'fee-due'
                  ? 'bg-blue-700 hover:bg-blue-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              onClick={() => setActiveTab('fee-due')}
            >
              Due List
            </button>
            <button
              type="button"
              className={`h-[44px] px-4 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                activeTab === 'fee-report'
                  ? 'bg-blue-700 hover:bg-blue-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              onClick={() => setActiveTab('fee-report')}
            >
              Fee Report
            </button>
          </nav>
        </div>
      </header>

      <div className="max-w-[1200px] mx-auto p-4 md:p-6">
        {activeTab === 'enquiries' ? (
          <EnquiryList hideHeader />
        ) : activeTab === 'fees' ? (
          <FeeStructure />
        ) : activeTab === 'fee-collect' ? (
          <FeeCollect />
        ) : activeTab === 'fee-due' ? (
          <FeeDueList />
        ) : activeTab === 'fee-report' ? (
          <FeeReport />
        ) : editingStudent ? (
          <StudentEdit
            student={editingStudent}
            onSuccess={(updated) => {
              setEditingStudent(null);
              setSelectedStudentId(updated._id || updated.id || selectedStudentId);
            }}
            onCancel={() => setEditingStudent(null)}
          />
        ) : selectedStudentId ? (
          <StudentDetail
            studentId={selectedStudentId}
            onBack={() => setSelectedStudentId(null)}
            onEdit={(student) => setEditingStudent(student)}
          />
        ) : (
          <StudentList
            onGoToEnquiries={() => setActiveTab('enquiries')}
            onSelectStudent={(student) => setSelectedStudentId(student._id || student.id)}
          />
        )}
      </div>
    </div>
  );
}
