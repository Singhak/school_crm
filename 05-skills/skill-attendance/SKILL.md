# SKILL: skill-attendance
## Attendance Management - School CRM MVP

> Ye Skill STORY-301 to STORY-305 ke liye hai.
> MVP me Student Attendance manual hogi, Biometric nahi.

## 1. Purpose
Roz Class-wise Attendance mark karna, Absent ko Alert bhejna, Leave manage karna, Report dekhna, Correction karna.

## 2. Data Models

### Attendance - server/features/attendance/attendance-model.js
- studentId: ObjectId - Student se Link, Data Copy mat karo
- className: String
- date: Date - YYYY-MM-DD, Time mat rakho, sirf Date
- status: String - Present / Absent / Late / Leave
- markedBy: String - Kisne mark kiya
- markedAt: Date

### Leave - server/features/attendance/leave-model.js
- studentId: ObjectId
- fromDate: Date, toDate: Date
- reason: String - Required
- status: String - Pending / Approved / Rejected
- appliedBy: String, approvedBy: String

### AttendanceReminder - server/features/attendance/attendance-reminder-model.js
- studentId: ObjectId, attendanceId: ObjectId, date: Date
- message: String, channel: WhatsApp, status: Sent / Failed / Pending, sentAt, sentBy

### Correction
- Attendance me hi correction entry, type=correction, linkedAttendanceId, reason

## 3. Business Rules - Guardrails
1. Ek Student ki ek din me ek hi Attendance - Duplicate mat banao
2. Future date par Attendance mat mark karo
3. Attendance Delete kabhi mat karo, sirf Correction Entry
4. Correction bina Reason ke mat karo
5. Absent Alert ek din me ek Student ko 1 hi baar - Duplicate mat bhejo
6. Leave bina Reason ke mat lo, From > To mat hone do
7. Overlapping Leave mat lo - Ek hi din ki 2 Leave nahi
8. Student model ko mat badlo
9. MVP me Real WhatsApp API mat jodo, Log + DB Save karo
10. Bulk me 50 se zyada mat bhejo

## 4. API Pattern
- GET /api/attendance?class=&date=
- POST /api/attendance/mark
- GET /api/attendance/report/summary?class=&month=
- GET /api/attendance/absent?date=&class=
- POST /api/attendance/notify/:studentId, POST /api/attendance/notify/bulk
- POST /api/attendance/leave, PUT /api/attendance/leave/:id/approve, /reject
- POST /api/attendance/correction
- Response: Success { success: true, data: {...} } / Error { success: false, message: "..." }

## 5. WhatsApp Template - Absent Alert
```
Namaste, {Parent Naam} ji,
{Student Naam} (Class {Class}) aaj {Date} ko School nahi aaya hai.
Kripya batayein, kya wajah hai?
- {School Naam}
```

## 6. UI Pattern - 11-design V2
- Stack: React + Tailwind, client/ me, public/ me nahi
- Files:
  - client/src/pages/AttendanceMark.jsx
  - client/src/pages/AttendanceReport.jsx
  - client/src/pages/AbsentList.jsx
  - client/src/pages/LeaveList.jsx
  - client/src/pages/AttendanceLedger.jsx
  - client/src/components/AttendanceCard.jsx, LeaveCard.jsx
  - client/src/services/attendanceService.js + notificationService.js
- Attendance Mark Page: Class Select, Date Select, Student List, Har Row me P / A / Late Button, Save Button neeche
- Report Page: Stats Cards upar, Filter Class + Month, Student-wise % Table
- Layout: Sidebar 260px + Topbar 64px, Button 44px, Input 44px, Radius 16px Card, Label upar, Error neeche Red me, Primary Blue #1E40AF
- Empty State: Icon + Title + Button

## 7. Eval - Kya Pass Hona Chahiye
- Ek din me duplicate Attendance nahi banni chahiye
- Future date par Error aana chahiye
- Absent Alert DB me Entry banni chahiye
- Leave bina Reason ke Error
- Correction se Original Delete nahi hona chahiye

## 8. Common Mistakes - Ye Mat Karna
- Duplicate Attendance mat banao
- Future date par Attendance mat mark karo
- Attendance Delete mat karo
- Real WhatsApp API abhi mat jodo
- Student ka Data Copy mat karo, sirf studentId rakho
- Attendance ka Data save kiye bina mat chhodo
