import React, { useState } from 'react';
import Dashboard from './pages/Dashboard';
import NoticeList from './pages/NoticeList';
import HomeworkList from './pages/HomeworkList';
import HomeworkDetail from './pages/HomeworkDetail';
import NotificationHistory from './pages/NotificationHistory';
import EnquiryList from './pages/EnquiryList';
import StudentDetail from './pages/StudentDetail';
import StudentEdit from './pages/StudentEdit';
import StudentList from './pages/StudentList';
import FeeStructure from './pages/FeeStructure';
import FeeCollect from './pages/FeeCollect';
import FeeDueList from './pages/FeeDueList';
import FeeLedger from './pages/FeeLedger';
import FeeReport from './pages/FeeReport';
import AttendanceMark from './pages/AttendanceMark';
import AttendanceReport from './pages/AttendanceReport';
import AbsentList from './pages/AbsentList';
import LeaveList from './pages/LeaveList';
import AttendanceLedger from './pages/AttendanceLedger';
import TeacherList from './pages/TeacherList';
import TeacherProfile from './pages/TeacherProfile';
import TeacherAssign from './pages/TeacherAssign';
import Timetable from './pages/Timetable';
import TeacherLeave from './pages/TeacherLeave';
import TeacherReport from './pages/TeacherReport';
import TeacherLedger from './pages/TeacherLedger';
import ExamList from './pages/ExamList';
import MarksEntry from './pages/MarksEntry';
import ResultList from './pages/ResultList';
import ReportCard from './pages/ReportCard';
import ResultNotify from './pages/ResultNotify';
import ExamAnalysis from './pages/ExamAnalysis';
import MarksLedger from './pages/MarksLedger';
import {
  BarChartIcon,
  BellIcon,
  CalendarIcon,
  ClipboardListIcon,
  HomeIcon,
  LayersIcon,
  MenuIcon,
  SearchIcon,
  UsersIcon,
  WalletIcon,
} from './components/Icons';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', title: 'Dashboard', Icon: HomeIcon },
  { id: 'notices', label: 'Notice Board', title: 'Notice Board & Announcements', Icon: BellIcon },
  { id: 'homework', label: 'Homework', title: 'Homework Assign & View', Icon: ClipboardListIcon },
  { id: 'notifications', label: 'Notify & Ledger', title: 'Corrections & WhatsApp Notifications', Icon: BellIcon },
  { id: 'enquiries', label: 'Enquiry List', title: 'Enquiry List', Icon: ClipboardListIcon },
  { id: 'students', label: 'Student List', title: 'Student List', Icon: UsersIcon },
  { id: 'teachers', label: 'Teacher List', title: 'Teacher Management', Icon: UsersIcon },
  { id: 'teacher-assign', label: 'Class Assign', title: 'Class-Subject Assign', Icon: LayersIcon },
  { id: 'timetable', label: 'Timetable', title: 'Weekly Timetable', Icon: CalendarIcon },
  { id: 'teacher-leave', label: 'Teacher Leave', title: 'Teacher Leave & Approval', Icon: ClipboardListIcon },
  { id: 'teacher-report', label: 'Teacher Report', title: 'Teacher Attendance Report', Icon: BarChartIcon },
  { id: 'teacher-ledger', label: 'Teacher Ledger', title: 'Teacher Ledger & Correction', Icon: ClipboardListIcon },
  { id: 'attendance', label: 'Attendance', title: 'Mark Daily Attendance', Icon: CalendarIcon },
  {
    id: 'attendance-report',
    label: 'Attendance Report',
    title: 'Attendance Report',
    Icon: BarChartIcon,
  },
  {
    id: 'absent-alerts',
    label: 'Absent Alerts',
    title: 'Absent Notification - WhatsApp',
    Icon: BellIcon,
  },
  {
    id: 'leave-management',
    label: 'Leave Requests',
    title: 'Leave Application & Approval',
    Icon: ClipboardListIcon,
  },
  {
    id: 'attendance-ledger',
    label: 'Attendance Ledger',
    title: 'Attendance Ledger & Correction',
    Icon: ClipboardListIcon,
  },
  { id: 'fees', label: 'Fee Structure', title: 'Fee Structure', Icon: LayersIcon },
  { id: 'fee-collect', label: 'Fee Collect', title: 'Fee Collect', Icon: WalletIcon },
  { id: 'fee-ledger', label: 'Fee Ledger', title: 'Fee Ledger', Icon: ClipboardListIcon },
  { id: 'fee-due', label: 'Due List', title: 'Fee Due List & Reminders', Icon: BellIcon },
  { id: 'fee-report', label: 'Reports', title: 'Fee Collection Report', Icon: BarChartIcon },
  { id: 'exams', label: 'Exam Setup', title: 'Exam Setup', Icon: ClipboardListIcon },
  { id: 'marks-entry', label: 'Marks Entry', title: 'Marks Entry', Icon: ClipboardListIcon },
  { id: 'results', label: 'Results & Cards', title: 'Result & Report Card', Icon: BarChartIcon },
  { id: 'result-notify', label: 'Result Notify', title: 'Result Publish & Notification', Icon: BellIcon },
  { id: 'exam-analysis', label: 'Exam Analysis', title: 'Exam Analysis & Top 5', Icon: BarChartIcon },
  { id: 'marks-ledger', label: 'Marks Ledger', title: 'Marks Ledger & Correction', Icon: ClipboardListIcon },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedHomeworkId, setSelectedHomeworkId] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState(null);
  const [ledgerTeacherId, setLedgerTeacherId] = useState('');
  const [reportCardSelection, setReportCardSelection] = useState(null);
  const [notifyExamId, setNotifyExamId] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [topbarSearch, setTopbarSearch] = useState('');

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];

  function handleSelectTab(tabId) {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    if (tabId === 'homework') {
      setSelectedHomeworkId(null);
    }
    if (tabId === 'students') {
      setSelectedStudentId(null);
      setEditingStudent(null);
    }
    if (tabId === 'teachers') {
      setSelectedTeacherId(null);
    }
    if (tabId === 'results') {
      setReportCardSelection(null);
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

          <div className="flex items-center gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (activeTab === 'dashboard' || activeTab === 'fees' || activeTab === 'fee-report') {
                  handleSelectTab('enquiries');
                }
              }}
              className="hidden sm:block relative w-56 md:w-64"
            >
              <SearchIcon className="w-[18px] h-[18px] text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={topbarSearch}
                onChange={(e) => setTopbarSearch(e.target.value)}
                placeholder="Search..."
                aria-label="Topbar Search"
                className="w-full h-[40px] rounded-[10px] border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
              />
            </form>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200">
              <span className="w-6 h-6 rounded-full bg-blue-700 text-white text-xs font-bold flex items-center justify-center">
                A
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-slate-700">
                Admin
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <div className="max-w-[1280px] mx-auto">
            {activeTab === 'dashboard' ? (
              <Dashboard onNavigate={handleSelectTab} />
            ) : activeTab === 'notices' ? (
              <NoticeList />
            ) : activeTab === 'homework' ? (
              selectedHomeworkId ? (
                <HomeworkDetail
                  homeworkId={selectedHomeworkId}
                  onBack={() => setSelectedHomeworkId(null)}
                />
              ) : (
                <HomeworkList onOpenHomework={(hw) => setSelectedHomeworkId(hw._id)} />
              )
            ) : activeTab === 'notifications' ? (
              <NotificationHistory />
            ) : activeTab === 'enquiries' ? (
              <EnquiryList hideHeader externalSearch={topbarSearch} />
            ) : activeTab === 'attendance' ? (
              <AttendanceMark />
            ) : activeTab === 'attendance-report' ? (
              <AttendanceReport />
            ) : activeTab === 'absent-alerts' ? (
              <AbsentList />
            ) : activeTab === 'leave-management' ? (
              <LeaveList />
            ) : activeTab === 'attendance-ledger' ? (
              <AttendanceLedger />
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
            ) : activeTab === 'exams' ? (
              <ExamList />
            ) : activeTab === 'marks-entry' ? (
              <MarksEntry />
            ) : activeTab === 'results' ? (
              reportCardSelection ? (
                <ReportCard
                  examId={reportCardSelection.examId}
                  studentId={reportCardSelection.studentId}
                  onBack={() => setReportCardSelection(null)}
                />
              ) : (
                <ResultList
                  onSelectStudent={(selection) => setReportCardSelection(selection)}
                  onGoToMarksEntry={() => handleSelectTab('marks-entry')}
                  onGoToResultNotify={(examId) => {
                    setNotifyExamId(examId || '');
                    handleSelectTab('result-notify');
                  }}
                />
              )
            ) : activeTab === 'result-notify' ? (
              <ResultNotify
                initialExamId={notifyExamId}
                onGoToResults={() => handleSelectTab('results')}
              />
            ) : activeTab === 'exam-analysis' ? (
              <ExamAnalysis />
            ) : activeTab === 'marks-ledger' ? (
              <MarksLedger />
            ) : activeTab === 'teacher-assign' ? (
              <TeacherAssign onOpenTimetable={() => handleSelectTab('timetable')} />
            ) : activeTab === 'timetable' ? (
              <Timetable onGoToAssign={() => handleSelectTab('teacher-assign')} />
            ) : activeTab === 'teacher-leave' ? (
              <TeacherLeave />
            ) : activeTab === 'teacher-report' ? (
              <TeacherReport
                onOpenLedger={(tid) => {
                  setLedgerTeacherId(tid);
                  handleSelectTab('teacher-ledger');
                }}
              />
            ) : activeTab === 'teacher-ledger' ? (
              <TeacherLedger initialTeacherId={ledgerTeacherId} />
            ) : activeTab === 'teachers' ? (
              selectedTeacherId ? (
                <TeacherProfile
                  teacherId={selectedTeacherId}
                  onBack={() => setSelectedTeacherId(null)}
                />
              ) : (
                <TeacherList
                  onSelectTeacher={(teacher) => setSelectedTeacherId(teacher._id || teacher.id)}
                />
              )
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
