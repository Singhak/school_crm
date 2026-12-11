import React, { useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import Layout from './components/Layout';
import Login from './pages/Login';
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

export default function App() {
  const isLoginRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/login' || window.location.pathname === '/login/');

  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedHomeworkId, setSelectedHomeworkId] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState(null);
  const [ledgerTeacherId, setLedgerTeacherId] = useState('');
  const [reportCardSelection, setReportCardSelection] = useState(null);
  const [notifyExamId, setNotifyExamId] = useState('');
  const [topbarSearch, setTopbarSearch] = useState('');

  function handleSelectTab(tabId) {
    setActiveTab(tabId);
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

  if (isLoginRoute) {
    return (
      <ThemeProvider>
        <Login />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <Layout
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        topbarSearch={topbarSearch}
        onTopbarSearchChange={setTopbarSearch}
        onTopbarSearchSubmit={() => {
          if (activeTab === 'dashboard' || activeTab === 'fees' || activeTab === 'fee-report') {
            handleSelectTab('enquiries');
          }
        }}
      >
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
      </Layout>
    </ThemeProvider>
  );
}
