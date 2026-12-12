import React, { useEffect, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import Layout from './components/Layout';
import ProtectedRoute, { ACCESS_DENIED_KEY } from './components/ProtectedRoute';
import Toast from './components/Toast';
import FCMSetup from './components/FCMSetup';
import Login from './pages/Login';
import Landing, { SIGNUP_BLOCKED_KEY } from './pages/Landing';
import BookDemo from './pages/BookDemo';
import SuperAdminLeads from './pages/SuperAdminLeads';
import Onboarding from './pages/Onboarding';
import { getProgress as getOnboardingProgress } from './services/onboardingService';
import { MESSAGES } from './constants/messages';
import Dashboard from './pages/Dashboard';
import OwnerDashboard from './pages/OwnerDashboard';
import PrincipalDashboard from './pages/PrincipalDashboard';
import AccountantDashboard from './pages/AccountantDashboard';
import ReceptionistDashboard from './pages/ReceptionistDashboard';
import ParentDashboard from './pages/ParentDashboard';
import UserDetail from './pages/UserDetail';
import RoleMigrationModal from './components/RoleMigrationModal';
import TeacherDashboard from './pages/TeacherDashboard';
import TeacherMyClasses from './pages/TeacherMyClasses';
import TeacherMyProfile from './pages/TeacherMyProfile';
import NoticeList from './pages/NoticeList';
import HomeworkList from './pages/HomeworkList';
import HomeworkDetail from './pages/HomeworkDetail';
import NotificationHistory from './pages/NotificationHistory';
import EnquiryList from './pages/EnquiryList';
import EnquiryForm from './pages/EnquiryForm';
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
  const pathname =
    typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') || '/' : '/';
  const hasToken =
    typeof window !== 'undefined' && Boolean(window.localStorage.getItem('token'));

  const isSignupRoute = pathname === '/signup';
  const isLoginRoute = pathname === '/login';
  const isBookDemoRoute = pathname === '/book-demo';
  const isOnboardingRoute = pathname === '/onboarding';
  const isLandingRoute = pathname === '/';
  const isPublicRoute =
    isLandingRoute || isLoginRoute || isBookDemoRoute || isOnboardingRoute || isSignupRoute;
  const isTeacherRoute = pathname.startsWith('/teacher/') || pathname === '/teacher-dashboard';
  const isBlockedTeacherPath =
    pathname === '/fees' ||
    pathname.startsWith('/fees/') ||
    pathname === '/settings' ||
    pathname.startsWith('/settings/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/');
  const isDashboardRoute = !isPublicRoute;
  const isSuperAdminRoute =
    pathname === '/admin' ||
    pathname === '/super-admin/leads' ||
    pathname === '/admin/leads';

  const PATH_TO_TAB = {
    '/admin': 'super-admin-leads',
    '/super-admin/leads': 'super-admin-leads',
    '/admin/leads': 'super-admin-leads',
    '/enquiries/new': 'enquiries-new',
    '/enquiries': 'enquiries',
    '/students': 'students',
    '/users': 'users',
    '/notices': 'notices',
    '/homework': 'homework',
    '/notifications': 'notifications',
    '/fees': 'fees',
    '/fees/structure': 'fees',
    '/fees/collect': 'fee-collect',
    '/fees/ledger': 'fee-ledger',
    '/fees/due': 'fee-due',
    '/fees/report': 'fee-report',
    '/attendance': 'attendance',
    '/attendance/report': 'attendance-report',
    '/attendance/absent': 'absent-alerts',
    '/attendance/leave': 'leave-management',
    '/attendance/ledger': 'attendance-ledger',
    '/teachers': 'teachers',
    '/teachers/assign': 'teacher-assign',
    '/teachers/timetable': 'timetable',
    '/teachers/leave': 'teacher-leave',
    '/teachers/report': 'teacher-report',
    '/teachers/ledger': 'teacher-ledger',
    '/exams': 'exams',
    '/marks': 'marks-entry',
    '/results': 'results',
    '/results/notify': 'result-notify',
    '/exams/analysis': 'exam-analysis',
    '/marks/ledger': 'marks-ledger',
    '/teacher/my-classes': 'my-classes',
    '/teacher/timetable': 'timetable',
    '/teacher/attendance': 'attendance',
    '/teacher/homework': 'homework',
    '/teacher/marks': 'marks-entry',
    '/teacher/notices': 'notices',
    '/teacher/profile': 'teacher-profile',
    '/parent/children': 'my-children',
    '/parent/attendance': 'parent-attendance',
    '/parent/fees': 'parent-fees',
    '/parent/profile': 'parent-profile',
  };

  const TAB_TO_PATH = {
    'super-admin-leads': '/admin',
    'enquiries-new': '/enquiries/new',
    enquiries: '/enquiries',
    students: '/students',
    users: '/users',
    notices: '/notices',
    homework: '/homework',
    notifications: '/notifications',
    fees: '/fees',
    'fee-collect': '/fees/collect',
    'fee-ledger': '/fees/ledger',
    'fee-due': '/fees/due',
    'fee-report': '/fees/report',
    attendance: '/attendance',
    'attendance-report': '/attendance/report',
    'absent-alerts': '/attendance/absent',
    'leave-management': '/attendance/leave',
    'attendance-ledger': '/attendance/ledger',
    teachers: '/teachers',
    'teacher-assign': '/teachers/assign',
    timetable: '/teachers/timetable',
    'teacher-leave': '/teachers/leave',
    'teacher-report': '/teachers/report',
    'teacher-ledger': '/teachers/ledger',
    exams: '/exams',
    'marks-entry': '/marks',
    results: '/results',
    'result-notify': '/results/notify',
    'exam-analysis': '/exams/analysis',
    'marks-ledger': '/marks/ledger',
    'my-classes': '/teacher/my-classes',
    'teacher-profile': '/teacher/profile',
    'my-children': '/parent/children',
    'parent-attendance': '/parent/attendance',
    'parent-fees': '/parent/fees',
    'parent-profile': '/parent/profile',
  };

  function resolveInitialTab(targetPath = pathname) {
    return PATH_TO_TAB[targetPath] || 'dashboard';
  }

  const [activeTab, setActiveTab] = useState(resolveInitialTab);
  const [signupToastOpen, setSignupToastOpen] = useState(false);
  const [accessDeniedToastOpen, setAccessDeniedToastOpen] = useState(false);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState(MESSAGES.AUTH_ACCESS_DENIED);

  useEffect(() => {
    if (isSignupRoute && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(SIGNUP_BLOCKED_KEY, MESSAGES.SIGNUP_DISABLED);
      } catch {
        // Ignore storage errors
      }
      window.location.replace('/');
      return;
    }

    if (isSuperAdminRoute && !hasToken && typeof window !== 'undefined') {
      window.location.replace('/login');
      return;
    }

    if (typeof window !== 'undefined') {
      const onboardingToken = window.localStorage.getItem('onboarding_token');
      const queryToken = new URLSearchParams(window.location.search).get('token');

      if (isOnboardingRoute && !queryToken && hasToken && !onboardingToken) {
        window.location.replace('/dashboard');
        return;
      }

      if (!isOnboardingRoute && onboardingToken) {
        getOnboardingProgress(onboardingToken)
          .then((res) => {
            const data = res && res.data ? res.data : {};
            if (data.onboardingComplete) {
              window.localStorage.removeItem('onboarding_token');
            } else {
              window.location.replace(`/onboarding?token=${encodeURIComponent(onboardingToken)}`);
            }
          })
          .catch(() => {
            if (isDashboardRoute && !hasToken) {
              window.location.replace(`/onboarding?token=${encodeURIComponent(onboardingToken)}`);
            }
          });
        return;
      }

      if (isDashboardRoute && !hasToken) {
        window.location.replace('/login');
        return;
      }
    }

    if (hasToken && typeof window !== 'undefined') {
      try {
        const msg = window.sessionStorage.getItem(SIGNUP_BLOCKED_KEY);
        if (msg) {
          window.sessionStorage.removeItem(SIGNUP_BLOCKED_KEY);
          setSignupToastOpen(true);
        }
        const deniedMsg = window.sessionStorage.getItem(ACCESS_DENIED_KEY);
        if (deniedMsg) {
          window.sessionStorage.removeItem(ACCESS_DENIED_KEY);
          setAccessDeniedMessage(deniedMsg);
          setAccessDeniedToastOpen(true);
        }
      } catch {
        // Ignore storage errors
      }
    }
  }, [isSignupRoute, isSuperAdminRoute, hasToken]);
  const [selectedHomeworkId, setSelectedHomeworkId] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState(null);
  const [ledgerTeacherId, setLedgerTeacherId] = useState('');
  const [reportCardSelection, setReportCardSelection] = useState(null);
  const [notifyExamId, setNotifyExamId] = useState('');
  const [topbarSearch, setTopbarSearch] = useState('');
  const [enquirySavedToastOpen, setEnquirySavedToastOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    function handlePopState() {
      const nextPath = window.location.pathname.replace(/\/+$/, '') || '/';
      setActiveTab(resolveInitialTab(nextPath));
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isLoginRoute) {
      document.title = 'School CRM - Login';
    } else if (isBookDemoRoute) {
      document.title = 'School CRM - Book Demo';
    } else if (isOnboardingRoute) {
      document.title = 'School CRM - School Onboarding';
    } else if (isLandingRoute) {
      document.title = 'School CRM - Every Enquiry Followed Up In 24h';
    } else {
      const labelMap = {
        dashboard: 'Dashboard',
        'enquiries-new': 'Add Enquiry',
        enquiries: 'Enquiry List',
        students: 'Student List',
        fees: 'Fee Structure',
        'fee-collect': 'Fee Collect',
        'fee-ledger': 'Fee Ledger',
        'fee-due': 'Fee Due List',
        'fee-report': 'Fee Reports',
        attendance: 'Attendance',
        'attendance-report': 'Attendance Report',
        'absent-alerts': 'Absent Alerts',
        'leave-management': 'Leave Requests',
        'attendance-ledger': 'Attendance Ledger',
        teachers: 'Teacher List',
        'teacher-assign': 'Class Assign',
        timetable: 'Timetable',
        'teacher-leave': 'Teacher Leave',
        'teacher-report': 'Teacher Report',
        'teacher-ledger': 'Teacher Ledger',
        exams: 'Exam Setup',
        'marks-entry': 'Marks Entry',
        results: 'Results & Report Cards',
        'result-notify': 'Result Notify',
        'exam-analysis': 'Exam Analysis',
        'marks-ledger': 'Marks Ledger',
        notices: 'Notice Board',
        homework: 'Homework',
        notifications: 'Notify & Ledger',
        users: 'User Roles',
        'super-admin-leads': 'Leads & Schools',
        'my-classes': 'My Classes',
        'teacher-profile': 'My Profile & Leave',
        'my-children': 'My Children',
        'parent-attendance': 'Child Attendance',
        'parent-fees': 'Child Fees',
        'parent-profile': 'Parent Profile',
      };
      document.title = `School CRM - ${labelMap[activeTab] || 'Workspace'}`;
    }
  }, [activeTab, isLandingRoute, isLoginRoute, isBookDemoRoute, isOnboardingRoute]);

  function handleSelectTab(tabId) {
    if (tabId === 'enquiries-pending') {
      if (typeof window !== 'undefined' && window.history && window.history.pushState) {
        window.history.pushState(null, '', '/enquiries?filter=pending');
      }
      setActiveTab('enquiries');
      return;
    }
    setActiveTab(tabId);
    if (typeof window !== 'undefined' && window.history && window.history.pushState) {
      if (tabId === 'dashboard') {
        const storedUserRaw = window.localStorage.getItem('user');
        let dashPath = '/dashboard';
        try {
          const parsed = storedUserRaw ? JSON.parse(storedUserRaw) : null;
          const r = String((parsed && parsed.role) || '').toLowerCase();
          if (r === 'owner') dashPath = '/owner-dashboard';
          else if (r === 'principal') dashPath = '/principal-dashboard';
          else if (r === 'accountant') dashPath = '/accountant-dashboard';
          else if (r === 'receptionist') dashPath = '/receptionist-dashboard';
          else if (r === 'teacher') dashPath = '/teacher-dashboard';
          else if (r === 'parent') dashPath = '/parent-dashboard';
          else if (r === 'superadmin') dashPath = '/admin';
        } catch {
          // ignore
        }
        if (window.location.pathname !== dashPath) {
          window.history.pushState(null, '', dashPath);
        }
      } else if (TAB_TO_PATH[tabId] && (window.location.pathname !== TAB_TO_PATH[tabId] || window.location.search)) {
        window.history.pushState(null, '', TAB_TO_PATH[tabId]);
      }
    }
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

  if (isSignupRoute) {
    return null;
  }

  if (isLoginRoute) {
    return (
      <ThemeProvider>
        <Login />
      </ThemeProvider>
    );
  }

  if (isBookDemoRoute) {
    return (
      <ThemeProvider>
        <BookDemo />
      </ThemeProvider>
    );
  }

  if (isOnboardingRoute) {
    return (
      <ThemeProvider>
        <Onboarding />
      </ThemeProvider>
    );
  }

  if (!hasToken && !isDashboardRoute && !isSuperAdminRoute) {
    return (
      <ThemeProvider>
        <Landing />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <ProtectedRoute allowedRoles={isSuperAdminRoute ? ['SuperAdmin'] : null}>
        {(sessionData) => {
          const userRole = (sessionData && (sessionData.role || (sessionData.user && sessionData.user.role))) || '';
          const normalizedRole = String(userRole).toLowerCase();
          const rawExtraRoles =
            (sessionData && sessionData.extraRoles) ||
            (sessionData && sessionData.user && sessionData.user.extraRoles) ||
            [];
          const extraRolesList = Array.isArray(rawExtraRoles)
            ? rawExtraRoles.map((r) => String(r).toLowerCase()).filter(Boolean)
            : [];
          const hasRole = (r) => normalizedRole === r || extraRolesList.includes(r);
          const isTeacher = normalizedRole === 'teacher';
          const isOwner = normalizedRole === 'owner';
          const isPrincipal = normalizedRole === 'principal';
          const isAccountant = normalizedRole === 'accountant';
          const isReceptionist = normalizedRole === 'receptionist';
          const isParent = normalizedRole === 'parent';
          const isSuperAdmin = normalizedRole === 'superadmin';
          const needsRoleMigration = normalizedRole === 'schooladmin';

          if (
            isSuperAdmin &&
            !isSuperAdminRoute &&
            pathname !== '/notifications' &&
            typeof window !== 'undefined'
          ) {
            try {
              window.sessionStorage.setItem(ACCESS_DENIED_KEY, MESSAGES.AUTH_ACCESS_DENIED);
            } catch {
              // Ignore storage errors
            }
            window.location.replace('/admin');
            return null;
          }

          if (
            isTeacher &&
            (isBlockedTeacherPath ||
              (pathname.startsWith('/enquiries') &&
                !hasRole('receptionist') &&
                !hasRole('owner') &&
                !hasRole('principal')) ||
              (pathname.startsWith('/users') && !hasRole('owner') && !hasRole('principal'))) &&
            !(
              (pathname.startsWith('/fees') && hasRole('accountant')) ||
              (pathname.startsWith('/admin') && hasRole('superadmin'))
            ) &&
            typeof window !== 'undefined'
          ) {
            try {
              window.sessionStorage.setItem(ACCESS_DENIED_KEY, MESSAGES.TEACHER_ACCESS_DENIED);
            } catch {
              // Ignore storage errors
            }
            window.location.replace('/teacher-dashboard');
            return null;
          }

          if (isOwner && !hasRole('principal') && !hasRole('teacher') && pathname === '/teacher/attendance' && typeof window !== 'undefined') {
            try {
              window.sessionStorage.setItem(ACCESS_DENIED_KEY, MESSAGES.AUTH_ACCESS_DENIED);
            } catch {
              // Ignore storage errors
            }
            window.location.replace('/owner-dashboard');
            return null;
          }

          if (
            isPrincipal &&
            !hasRole('accountant') &&
            (pathname === '/fees/collect' || pathname === '/fees/structure') &&
            typeof window !== 'undefined'
          ) {
            try {
              window.sessionStorage.setItem(ACCESS_DENIED_KEY, MESSAGES.AUTH_ACCESS_DENIED);
            } catch {
              // Ignore storage errors
            }
            window.location.replace('/principal-dashboard');
            return null;
          }

          if (
            isAccountant &&
            ((pathname.startsWith('/exams') && !hasRole('principal')) ||
              (pathname.startsWith('/marks') && !hasRole('principal') && !hasRole('teacher')) ||
              (pathname.startsWith('/notices') && !hasRole('principal') && !hasRole('teacher') && !hasRole('receptionist')) ||
              (pathname.startsWith('/attendance') && !hasRole('principal') && !hasRole('teacher')) ||
              (pathname.startsWith('/homework') && !hasRole('principal') && !hasRole('teacher')) ||
              (pathname.startsWith('/teachers/assign') && !hasRole('principal')) ||
              (pathname.startsWith('/enquiries') &&
                !hasRole('receptionist') &&
                !hasRole('owner') &&
                !hasRole('principal')) ||
              (pathname.startsWith('/users') && !hasRole('owner') && !hasRole('principal')) ||
              (pathname.startsWith('/admin') && !hasRole('superadmin'))) &&
            typeof window !== 'undefined'
          ) {
            try {
              window.sessionStorage.setItem(ACCESS_DENIED_KEY, MESSAGES.AUTH_ACCESS_DENIED);
            } catch {
              // Ignore storage errors
            }
            window.location.replace('/accountant-dashboard');
            return null;
          }

          if (
            isReceptionist &&
            ((pathname === '/fees/collect' && !hasRole('accountant')) ||
              (pathname.startsWith('/fees') && !hasRole('accountant') && !hasRole('owner')) ||
              (pathname.startsWith('/attendance') && !hasRole('principal') && !hasRole('teacher')) ||
              (pathname.startsWith('/homework') && !hasRole('principal') && !hasRole('teacher')) ||
              (pathname.startsWith('/exams') && !hasRole('principal')) ||
              (pathname.startsWith('/marks') && !hasRole('principal') && !hasRole('teacher')) ||
              (pathname.startsWith('/teachers') && !hasRole('principal')) ||
              (pathname.startsWith('/settings') && !hasRole('owner'))) &&
            typeof window !== 'undefined'
          ) {
            try {
              window.sessionStorage.setItem(ACCESS_DENIED_KEY, MESSAGES.AUTH_ACCESS_DENIED);
            } catch {
              // Ignore storage errors
            }
            window.location.replace('/receptionist-dashboard');
            return null;
          }

          if (
            isParent &&
            (pathname.startsWith('/enquiries') ||
              pathname.startsWith('/students') ||
              pathname.startsWith('/fees') ||
              pathname.startsWith('/teachers') ||
              pathname.startsWith('/admin') ||
              pathname.startsWith('/owner-dashboard') ||
              pathname.startsWith('/principal-dashboard') ||
              pathname.startsWith('/accountant-dashboard') ||
              pathname.startsWith('/receptionist-dashboard') ||
              pathname.startsWith('/teacher-dashboard')) &&
            typeof window !== 'undefined'
          ) {
            try {
              window.sessionStorage.setItem(ACCESS_DENIED_KEY, MESSAGES.AUTH_ACCESS_DENIED);
            } catch {
              // Ignore storage errors
            }
            window.location.replace('/parent-dashboard');
            return null;
          }

          return (
            <>
              {needsRoleMigration ? (
                <RoleMigrationModal user={sessionData && sessionData.user} />
              ) : null}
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
                userRole={userRole}
                extraRoles={extraRolesList}
              >
        {activeTab === 'dashboard' ? (
              isOwner ? (
                <OwnerDashboard sessionData={sessionData} onNavigate={handleSelectTab} />
              ) : isPrincipal ? (
                <PrincipalDashboard sessionData={sessionData} onNavigate={handleSelectTab} />
              ) : isAccountant ? (
                <AccountantDashboard sessionData={sessionData} onNavigate={handleSelectTab} />
              ) : isReceptionist ? (
                <ReceptionistDashboard sessionData={sessionData} onNavigate={handleSelectTab} />
              ) : isTeacher ? (
                <TeacherDashboard sessionData={sessionData} onNavigate={handleSelectTab} />
              ) : isParent ? (
                <ParentDashboard sessionData={sessionData} initialSection="dashboard" />
              ) : (
                <Dashboard onNavigate={handleSelectTab} />
              )
            ) : isParent &&
              (activeTab === 'my-children' ||
                activeTab === 'parent-attendance' ||
                activeTab === 'parent-fees' ||
                activeTab === 'homework' ||
                activeTab === 'notices' ||
                activeTab === 'results' ||
                activeTab === 'parent-profile') ? (
              <ParentDashboard sessionData={sessionData} initialSection={activeTab} />
            ) : activeTab === 'users' ? (
              <UserDetail sessionData={sessionData} />
            ) : activeTab === 'my-classes' ? (
              <TeacherMyClasses />
            ) : activeTab === 'teacher-profile' ? (
              <TeacherMyProfile sessionData={sessionData} />
            ) : activeTab === 'super-admin-leads' ? (
              <SuperAdminLeads />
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
            ) : activeTab === 'enquiries-new' ? (
              <EnquiryForm
                onSuccess={() => {
                  setEnquirySavedToastOpen(true);
                  handleSelectTab('enquiries');
                }}
                onCancel={() => handleSelectTab('enquiries')}
              />
            ) : activeTab === 'enquiries' ? (
              <EnquiryList
                hideHeader
                externalSearch={topbarSearch}
                onNewEnquiry={() => handleSelectTab('enquiries-new')}
              />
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
              <FCMSetup enabled={hasToken} />
              <Toast
                open={signupToastOpen}
                title={MESSAGES.SIGNUP_DISABLED}
                subtitle=""
                tone="warning"
                onClose={() => setSignupToastOpen(false)}
              />
              <Toast
                open={accessDeniedToastOpen}
                title={accessDeniedMessage}
                subtitle=""
                tone="warning"
                onClose={() => setAccessDeniedToastOpen(false)}
              />
              <Toast
                open={enquirySavedToastOpen}
                title="Enquiry saved"
                subtitle="New enquiry has been added to the list."
                tone="success"
                onClose={() => setEnquirySavedToastOpen(false)}
              />
            </>
          );
        }}
      </ProtectedRoute>
    </ThemeProvider>
  );
}
