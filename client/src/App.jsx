import React, { useState } from 'react';
import EnquiryList from './pages/EnquiryList';
import StudentDetail from './pages/StudentDetail';
import StudentEdit from './pages/StudentEdit';
import StudentList from './pages/StudentList';
import FeeStructure from './pages/FeeStructure';
import FeeCollect from './pages/FeeCollect';
import FeeDueList from './pages/FeeDueList';
import FeeLedger from './pages/FeeLedger';
import FeeReport from './pages/FeeReport';
import {
  BarChartIcon,
  BellIcon,
  ClipboardListIcon,
  LayersIcon,
  MenuIcon,
  UsersIcon,
  WalletIcon,
} from './components/Icons';

const NAV_ITEMS = [
  { id: 'enquiries', label: 'Enquiry List', title: 'Enquiry List', Icon: ClipboardListIcon },
  { id: 'students', label: 'Student List', title: 'Student List', Icon: UsersIcon },
  { id: 'fees', label: 'Fee Structure', title: 'Fee Structure', Icon: LayersIcon },
  { id: 'fee-collect', label: 'Fee Collect', title: 'Fee Collect', Icon: WalletIcon },
  { id: 'fee-ledger', label: 'Fee Ledger', title: 'Fee Ledger', Icon: ClipboardListIcon },
  { id: 'fee-due', label: 'Due List', title: 'Fee Due List & Reminders', Icon: BellIcon },
  { id: 'fee-report', label: 'Reports', title: 'Fee Collection Report', Icon: BarChartIcon },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('enquiries');
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];

  function handleSelectTab(tabId) {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    if (tabId === 'students') {
      setSelectedStudentId(null);
      setEditingStudent(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 md:hidden print:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Left Sidebar - 260px Desktop, Drawer Mobile */}
      <aside
        className={`print:hidden fixed md:static inset-y-0 left-0 z-40 w-[260px] shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
        aria-label="Sidebar Navigation"
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold text-sm">
              SC
            </div>
            <div>
              <span className="block text-base font-bold text-slate-900 leading-tight">
                School CRM
              </span>
              <span className="block text-xs text-slate-500">Admin Portal</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.Icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full h-[44px] px-3.5 rounded-[10px] text-sm font-semibold flex items-center gap-3 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-[18px] h-[18px] ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500">
          Academic Year 2026-27
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="print:hidden h-16 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden h-[44px] w-[44px] rounded-[10px] border border-slate-200 bg-white text-slate-700 flex items-center justify-center cursor-pointer"
              aria-label="Toggle menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 truncate">
              {currentNav.title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              Admin
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <div className="max-w-[1280px] mx-auto">
            {activeTab === 'enquiries' ? (
              <EnquiryList hideHeader />
            ) : activeTab === 'fees' ? (
              <FeeStructure />
            ) : activeTab === 'fee-collect' ? (
              <FeeCollect />
            ) : activeTab === 'fee-ledger' ? (
              <FeeLedger />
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
                onGoToEnquiries={() => handleSelectTab('enquiries')}
                onSelectStudent={(student) => setSelectedStudentId(student._id || student.id)}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
