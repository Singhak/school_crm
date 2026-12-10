# EPIC-03 - Attendance Management
## School CRM - Epic 03

### Epic ID
EPIC-03

### Status
Not Started - 301 to 305 Pending

### Owner
Team Lead - Anil Singh

### Target School
200-1500 students, Hindi + English Medium, Private School

---

## 1. Problem
School me Attendance Register / Copy me hoti hai.
- Kaun aaya, kaun nahi aaya, pata nahi chalta
- Absent wale Parents ko batana padta hai, call karke
- Monthly % nikalne me time lagta hai
- Leave ka record alag copy me hota hai, kho jaata hai
- Galat Attendance ko kaat ke thik karte hain, audit nahi rehta

## 2. Goal
Ek hi jagah se Daily Attendance, Absent Alert, Leave, Report, Correction - sab manage ho.
- Teacher roz Class-wise Attendance mark kare, ek baar
- Absent wale Parent ko WhatsApp jaye, duplicate na jaye
- Principal ko Monthly % dikhe, Class-wise / Student-wise
- Leave Apply + Approve ek jagah ho
- Galat Attendance Correction se thik ho, Delete na ho, Audit rahe

## 3. Users
- Teacher - Daily Attendance mark karega
- Admin - Absent Alert bhejega, Leave approve karega, Correction karega
- Principal - Report dekhega
- Parent - Absent Alert paayega, Leave apply karega (MVP me Admin ke through)

## 4. Stories In This Epic

| Story | Title | Status | Skill | Eval |
|---|---|---|---|---|
| STORY-301 | Mark Daily Attendance | Pending | skill-attendance | golden-tests-STORY-301.md |
| STORY-302 | Attendance Report + Monthly Summary | Pending | skill-attendance | golden-tests-STORY-302.md |
| STORY-303 | Absent Notification - WhatsApp | Pending | skill-attendance + skill-notification | golden-tests-STORY-303.md |
| STORY-304 | Leave Application + Approval | Pending | skill-attendance | golden-tests-STORY-304.md |
| STORY-305 | Attendance Correction + Audit | Pending | skill-attendance | golden-tests-STORY-305.md |

### Story Order - Run One By One
```
301 Mark Attendance -> 302 Report -> 303 Absent Alert -> 304 Leave -> 305 Correction
```
- Ek time par ek Developer, ek Story, ek Task
- Har Story: Branch from develop -> Eval Pass -> Commit -> PR to develop -> Merge
- Agli Story tabhi shuru karo jab pichhli Merge ho gayi ho

## 5. Features - Summary

### 301 - Mark Daily Attendance
- Class + Date select, Student list, P / A / Late mark
- Ek din me ek Class ki ek hi baar Attendance, duplicate blocked
- Future date par Attendance nahi

### 302 - Attendance Report
- Summary Cards, Date / Month / Class Filter
- Student-wise % , Class-wise %
- Daily List, Monthly Register view

### 303 - Absent Notification
- Aaj ke Absent ki List, Single + Bulk (Max 50)
- WhatsApp Template, Duplicate same day blocked
- DB Entry must be saved

### 304 - Leave Application
- Leave Apply - From / To, Reason required
- Approve / Reject, Approved Leave Attendance me Leave dikhe
- Overlapping Leave blocked

### 305 - Correction + Audit
- Full Ledger with Original + Correction
- Correction with Reason, Original never deleted
- Delete NOT allowed

## 6. Data Models

### Attendance - From 301
- studentId, className, date, status (Present / Absent / Late / Leave), markedBy, markedAt

### Leave - From 304
- studentId, fromDate, toDate, reason, status (Pending / Approved / Rejected), appliedBy, approvedBy

### AttendanceReminder - From 303
- studentId, attendanceId, date, message, channel=WhatsApp, status, sentAt, sentBy

### Correction - From 305
- Part of Attendance with type=correction, linkedAttendanceId, reason
- No delete, only correction entry

### Rules
- Student model ko mat badlo
- Attendance row ko kabhi Delete mat karo
- Ek Student ki ek din me ek hi Attendance entry

## 7. APIs - Summary

### 301
- GET /api/attendance?class=&date=
- POST /api/attendance/mark
- GET /api/attendance/class-list?class=

### 302
- GET /api/attendance/report/summary?class=&month=
- GET /api/attendance/report/student-wise?studentId=&month=
- GET /api/attendance/report/class-wise?month=
- GET /api/attendance/report/daily?date=&class=

### 303
- GET /api/attendance/absent?date=&class=
- POST /api/attendance/notify/:studentId
- POST /api/attendance/notify/bulk
- GET /api/attendance/notify/history?studentId=

### 304
- POST /api/attendance/leave
- GET /api/attendance/leave?studentId=&status=
- PUT /api/attendance/leave/:id/approve
- PUT /api/attendance/leave/:id/reject

### 305
- GET /api/attendance/ledger?studentId=
- POST /api/attendance/correction
- GET /api/attendance/correction/history?studentId=

### Response Format - All APIs
- Success: { success: true, data: {...} }
- Error: { success: false, message: "..." }

## 8. UI - Common Rules
- Guideline: 11-design/ui-guidelines.md V2 Premium - 100% follow
- Stack: React + Tailwind, client/ only, public/ me nahi
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Top: Stats Cards with Icons
- Components: Button 44px, Input 44px, Radius 16px Card / 8px Input, Label upar, Error neeche Red me
- Colors: Primary Blue #1E40AF, apne man se color mat banao
- Empty State: Icon + Title + Button
- Mobile: 1 Column, Desktop: 2 Column
- Failed to fetch nahi aana chahiye, Retry Button ke saath Error dikhao

## 9. Skills Used
- 05-skills/skill-attendance/SKILL.md - For 301, 302, 304, 305 + 303
- 05-skills/skill-notification/SKILL.md - For 303 Absent Alert

## 10. Stories + Evals - File Paths
- Stories: 02-product/stories/STORY-301-mark-attendance.md, STORY-302-attendance-report.md, STORY-303-absent-notification.md, STORY-304-leave-management.md, STORY-305-attendance-correction.md
- Evals: 09-evals/epic03/golden-tests-STORY-301.md, 302.md, 303.md, 304.md, 305.md
- Tasks: TASK-301, TASK-302, TASK-303, TASK-304, TASK-305 prompts - one by one

## 11. Out of Scope - Epic 03 Me Nahi
- Real WhatsApp Business API - MVP me Mock / Log only
- SMS / Email - Nahi
- Biometric / RFID Attendance - Nahi, Manual only in MVP
- Auto Absent Scheduler - Manual only
- Teacher Attendance - Alag Epic, abhi sirf Student Attendance

## 12. Definition of Done - Epic 03 Complete Tabhi Hoga Jab
- [ ] 301, 302, 303, 304, 305 sab develop me Merge ho gaye
- [ ] Har Story ka Eval Pass hai
- [ ] Har Story ka PR develop ko hai, main ko nahi
- [ ] Koi Hardcoded data nahi hai, sab DB se hai
- [ ] Koi Failed to fetch nahi hai
- [ ] UI 11-design V2 ke hisab se Premium hai
- [ ] Attendance Delete kabhi nahi hota, sirf Correction hota hai
- [ ] Ek din me ek Student ki ek hi Attendance hai

## 13. Next Epic After This
- Epic 04 - Teacher / Staff
- Decision pending - Team Lead will decide after Epic 03 complete
