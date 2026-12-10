# EPIC-04 - Teacher / Staff Management
## School CRM - Epic 04

### Epic ID
EPIC-04

### Status
Not Started - 401 to 405 Pending

### Owner
Team Lead - Anil Singh

### Target School
200-1500 students, Hindi + English Medium, Private School

---

## 1. Problem
School me Teacher ka record Register / Copy me hota hai.
- Kaunsa Teacher kis Class ko kya padhata hai, pata nahi chalta
- Teacher aaya ya nahi, pata nahi chalta
- Teacher ki Leave ka record alag jagah hota hai
- Timetable haath se banta hai, change karne me time lagta hai
- Galat Entry ko kaat ke thik karte hain, audit nahi rehta

## 2. Goal
Ek hi jagah se Teacher Profile, Class-Subject Assign, Timetable, Teacher Attendance, Leave, Correction - sab manage ho.
- Teacher ka Profile ek baar banao, sab jagah same dikhe
- Teacher ko Class-Subject assign karo, Timetable auto bane
- Roz Teacher Attendance mark ho
- Teacher Leave Apply + Approve ek jagah ho
- Galat Entry Correction se thik ho, Delete na ho

## 3. Users
- Admin - Teacher add karega, Assign karega, Leave approve karega
- Principal - Teacher Report dekhega
- Teacher - Apna Timetable, Attendance, Leave dekhega

## 4. Stories In This Epic

| Story | Title | Status | Skill | Eval |
|---|---|---|---|---|
| STORY-401 | Teacher Registration + Profile | Pending | skill-teacher | golden-tests-STORY-401.md |
| STORY-402 | Class-Subject Assign + Timetable | Pending | skill-teacher | golden-tests-STORY-402.md |
| STORY-403 | Teacher Attendance Mark | Pending | skill-teacher | golden-tests-STORY-403.md |
| STORY-404 | Teacher Leave + Approval | Pending | skill-teacher | golden-tests-STORY-404.md |
| STORY-405 | Teacher Correction + Audit + Report | Pending | skill-teacher | golden-tests-STORY-405.md |

### Story Order - Run One By One
```
401 Teacher Profile -> 402 Assign + Timetable -> 403 Teacher Attendance -> 404 Leave -> 405 Correction + Report
```
- Ek time par ek Developer, ek Story, ek Task
- Har Story: Branch from develop -> Eval Pass -> Commit -> PR to develop -> Merge
- Agli Story tabhi shuru karo jab pichhli Merge ho gayi ho

## 5. Features - Summary

### 401 - Teacher Registration + Profile
- Teacher Add: Naam, Mobile, Subject, Qualification, Joining Date, Salary (optional)
- Profile View / Edit, Search by Naam / Subject
- Duplicate Mobile blocked

### 402 - Class-Subject Assign + Timetable
- Teacher ko Class + Subject assign karo
- Ek Teacher ko ek Time par ek hi Class, overlapping blocked
- Weekly Timetable: Day, Period, Class, Subject, Teacher

### 403 - Teacher Attendance
- Daily Teacher Attendance: Present / Absent / Late / Leave
- Ek din me ek Teacher ki ek hi Attendance, duplicate blocked
- Future date blocked

### 404 - Teacher Leave
- Leave Apply: From / To, Reason required
- Approve / Reject, Approved Leave Attendance me Leave dikhe
- Overlapping Leave blocked

### 405 - Correction + Report + Audit
- Teacher Report: Total Teachers, Present Today, Absent Today, Leave Today
- Correction: Wrong Attendance / Profile Correction with Reason, Original never deleted
- Delete NOT allowed

## 6. Data Models

### Teacher - From 401
- name, mobile, subjects [String], qualification, joiningDate, status (Active / Inactive), salary (optional)

### TeacherAssign - From 402
- teacherId, className, subject, day, period, startTime, endTime

### TeacherAttendance - From 403
- teacherId, date, status (Present / Absent / Late / Leave), markedBy, markedAt

### TeacherLeave - From 404
- teacherId, fromDate, toDate, reason, status (Pending / Approved / Rejected), appliedBy, approvedBy

### Correction - From 405
- Part of TeacherAttendance / Teacher with type=correction, linkedId, reason
- No delete, only correction entry

### Rules
- Student / Admission / Fee / Attendance models ko mat badlo
- Teacher row ko kabhi Delete mat karo, sirf Inactive karo ya Correction karo
- Ek Teacher ki ek din me ek hi Attendance

## 7. APIs - Summary

### 401
- POST /api/teachers
- GET /api/teachers?search=&subject=
- GET /api/teachers/:id
- PUT /api/teachers/:id

### 402
- POST /api/teachers/assign
- GET /api/teachers/assign?teacherId=&class=
- GET /api/teachers/timetable?class=&day=
- DELETE /api/teachers/assign/:id - Only Assign delete allowed, Teacher delete NOT allowed

### 403
- GET /api/teachers/attendance?date=
- POST /api/teachers/attendance/mark

### 404
- POST /api/teachers/leave
- GET /api/teachers/leave?teacherId=&status=
- PUT /api/teachers/leave/:id/approve
- PUT /api/teachers/leave/:id/reject

### 405
- GET /api/teachers/report/summary?date=
- GET /api/teachers/ledger?teacherId=
- POST /api/teachers/correction
- GET /api/teachers/correction/history?teacherId=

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
- 05-skills/skill-teacher/SKILL.md - For 401 to 405

## 10. Stories + Evals - File Paths
- Stories: 02-product/stories/STORY-401-teacher-profile.md, STORY-402-assign-timetable.md, STORY-403-teacher-attendance.md, STORY-404-teacher-leave.md, STORY-405-teacher-correction.md
- Evals: 09-evals/epic04/golden-tests-STORY-401.md, 402.md, 403.md, 404.md, 405.md
- Tasks: TASK-401, TASK-402, TASK-403, TASK-404, TASK-405 prompts - one by one

## 11. Out of Scope - Epic 04 Me Nahi
- Teacher Salary Payment / Payroll - Nahi, sirf Salary field optional, Payment alag Epic
- Biometric Attendance - Nahi, Manual only
- Teacher Performance / Appraisal - Nahi
- SMS / Email - Nahi

## 12. Definition of Done - Epic 04 Complete Tabhi Hoga Jab
- [ ] 401, 402, 403, 404, 405 sab develop me Merge ho gaye
- [ ] Har Story ka Eval Pass hai
- [ ] Har Story ka PR develop ko hai, main ko nahi
- [ ] Koi Hardcoded data nahi hai, sab DB se hai
- [ ] Koi Failed to fetch nahi hai
- [ ] UI 11-design V2 ke hisab se Premium hai
- [ ] Teacher Delete kabhi nahi hota, sirf Inactive / Correction hota hai
- [ ] Ek din me ek Teacher ki ek hi Attendance hai

## 13. Next Epic After This
- Epic 05 - Exam / Result
- Decision pending - Team Lead will decide after Epic 04 complete
