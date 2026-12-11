# SKILL: skill-teacher
## Teacher / Staff Management - School CRM MVP

> Ye Skill STORY-401 to STORY-405 ke liye hai.
> MVP me Teacher ka Profile, Assign, Attendance, Leave, Correction hoga. Payroll nahi.

## 1. Purpose
Teacher ka record ek jagah rakhna, kis Teacher ko kya padhana hai, roz aaya ya nahi, Leave, Correction.

## 2. Data Models

### Teacher - server/features/teachers/teacher-model.js
- name: String - Required
- mobile: String - 10 digit, Unique, Required
- subjects: [String] - Maths, Hindi, English, etc.
- qualification: String - B.Ed, M.A, etc.
- joiningDate: Date
- status: String - Active / Inactive
- salary: Number - Optional, MVP me sirf field, Payment nahi

### TeacherAssign - server/features/teachers/teacher-assign-model.js
- teacherId: ObjectId - Teacher se Link, Data Copy mat karo
- className: String, subject: String
- day: String - Monday to Saturday
- period: Number - 1 to 8
- startTime: String, endTime: String

### TeacherAttendance - server/features/teachers/teacher-attendance-model.js
- teacherId: ObjectId, date: Date - YYYY-MM-DD only
- status: String - Present / Absent / Late / Leave
- markedBy: String, markedAt: Date

### TeacherLeave - server/features/teachers/teacher-leave-model.js
- teacherId: ObjectId, fromDate: Date, toDate: Date
- reason: String - Required
- status: String - Pending / Approved / Rejected
- appliedBy: String, approvedBy: String

### Correction
- TeacherAttendance / Teacher me hi correction entry, type=correction, linkedId, reason

## 3. Business Rules - Guardrails
1. Teacher Delete kabhi mat karo, sirf Inactive karo ya Correction karo
2. Duplicate Mobile mat banao - Ek Mobile par ek hi Teacher
3. Ek Teacher ko ek Time par ek hi Class assign karo - Overlapping Period blocked
4. Ek Teacher ki ek din me ek hi Attendance - Duplicate mat banao
5. Future date par Attendance mat mark karo
6. Attendance / Profile Correction bina Reason ke mat karo
7. Leave bina Reason ke mat lo, From > To mat hone do, Overlapping Leave mat lo
8. Student / Fee / Attendance models ko mat badlo
9. MVP me Payroll / Salary Payment mat jodo, sirf Salary field rakho
10. Bulk me 50 se zyada mat bhejo (agar bulk ho toh)

## 4. API Pattern
- POST /api/teachers, GET /api/teachers?search=&subject=, GET /api/teachers/:id, PUT /api/teachers/:id
- POST /api/teachers/assign, GET /api/teachers/timetable?class=&day=
- POST /api/teachers/attendance/mark, GET /api/teachers/attendance?date=
- POST /api/teachers/leave, PUT /api/teachers/leave/:id/approve, /reject
- POST /api/teachers/correction
- Response: Success { success: true, data: {...} } / Error { success: false, message: "..." }

## 5. UI Pattern - 11-design V2
- Stack: React + Tailwind, client/ me, public/ me nahi
- Files:
  - client/src/pages/TeacherList.jsx
  - client/src/pages/TeacherProfile.jsx
  - client/src/pages/TeacherAssign.jsx
  - client/src/pages/Timetable.jsx
  - client/src/pages/TeacherAttendance.jsx
  - client/src/pages/TeacherLeave.jsx
  - client/src/pages/TeacherLedger.jsx
  - client/src/components/TeacherCard.jsx
  - client/src/services/teacherService.js
- Teacher List: Search Naam / Subject, Filter Subject, Har Card me Naam, Mobile, Subjects, Status, View Button
- Assign Page: Teacher Select, Class Select, Subject Select, Day + Period Select, Save
- Attendance Page: Date Select, Teacher List, Har Row me P / A / Late Button, Save Button
- Layout: Sidebar 260px + Topbar 64px, Button 44px, Input 44px, Radius 16px Card, Label upar, Error neeche Red me, Primary Blue #1E40AF
- Empty State: Icon + Title + Button

## 6. Eval - Kya Pass Hona Chahiye
- Duplicate Mobile blocked
- Overlapping Assign blocked
- Duplicate Attendance same day blocked
- Future date blocked
- Leave bina Reason ke Error
- Correction se Original Delete nahi hona chahiye

## 7. Common Mistakes - Ye Mat Karna
- Teacher Delete mat karo
- Duplicate Mobile mat banao
- Overlapping Assign mat karo
- Duplicate Attendance mat banao
- Future date par Attendance mat mark karo
- Teacher ka Data Copy mat karo, sirf teacherId rakho
- Payroll abhi mat jodo

## 8. Rule 11 - Teacher Class Scope Guard
- Teacher sirf apni Assigned Class ko hi Notification, Homework, Notice, Attendance, aur Marks bhejega (TeacherAssign check)
- Assigned Class ke bahar kisi bhi Class par action lene par Backend 403 return karega
- Teacher ko sirf `/teacher-dashboard` aur Teacher View ke 7 pages hi dikhenge; Fees / Settings blocked rahenge
