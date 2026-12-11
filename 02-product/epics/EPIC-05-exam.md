# EPIC-05 - Exam / Result / Report Card
## School CRM - Epic 05

### Epic ID
EPIC-05

### Status
Not Started - 501 to 505 Pending

### Owner
Team Lead - Anil Singh

### Target School
200-1500 students, Hindi + English Medium, Private School

---

## 1. Problem
School me Exam ka record Register / Excel me hota hai.
- Kaunsi Class ka kaunsa Exam kab hai, pata nahi chalta
- Marks haath se jode jaate hain, galti ho jaati hai
- Report Card haath se banta hai, time lagta hai
- Parent ko Result pata karne ke liye school aana padta hai
- Galat Marks ko kaat ke thik karte hain, audit nahi rehta

## 2. Goal
Ek hi jagah se Exam Setup, Marks Entry, Result, Report Card, Publish, Correction - sab manage ho.
- Exam ek baar banao, sab Class ke liye same
- Teacher Marks dalega, Total / % / Grade auto bane
- Report Card ek click me Print ho
- Parent ko Result Publish par WhatsApp jaye
- Galat Marks Correction se thik ho, Delete na ho

## 3. Users
- Admin - Exam banayega, Result publish karega
- Teacher - Marks dalega
- Principal - Result dekhega, Analysis dekhega
- Parent - Report Card dekhega, Result Alert paayega

## 4. Stories In This Epic

| Story | Title | Status | Skill | Eval |
|---|---|---|---|---|
| STORY-501 | Exam Setup | Pending | skill-exam | golden-tests-STORY-501.md |
| STORY-502 | Marks Entry | Pending | skill-exam | golden-tests-STORY-502.md |
| STORY-503 | Result Calculation + Report Card | Pending | skill-exam | golden-tests-STORY-503.md |
| STORY-504 | Result Publish + Parent Notification | Pending | skill-exam + skill-notification | golden-tests-STORY-504.md |
| STORY-505 | Marks Correction + Audit + Analysis | Pending | skill-exam | golden-tests-STORY-505.md |

### Story Order - Run One By One
```
501 Exam Setup -> 502 Marks Entry -> 503 Result + Report Card -> 504 Publish + Notification -> 505 Correction + Analysis
```
- Ek time par ek Developer, ek Story, ek Task
- Har Story: Branch from develop -> Eval Pass -> Commit -> PR to develop -> Merge
- Agli Story tabhi shuru karo jab pichhli Merge ho gayi ho

## 5. Features - Summary

### 501 - Exam Setup
- Exam banao: Naam, Class, Academic Year, Date, Subjects, Total Marks per Subject
- Duplicate Exam blocked, Subjects me Total Marks >0

### 502 - Marks Entry
- Teacher Marks dalega: Student-wise, Subject-wise
- Marks 0 to Total Marks ke beech me hi, usse zyada blocked
- Ek Student ke ek Exam me ek hi baar Marks, duplicate blocked

### 503 - Result + Report Card
- Auto Calculation: Total, %, Grade, Pass / Fail, Rank
- Report Card: Student Naam, Class, Exam, Subject-wise Marks, Total, %, Grade, Print Button

### 504 - Publish + Notification
- Result Publish karo, tabhi Parent ko dikhe
- Publish ke baad WhatsApp Alert Parent ko: Result aaya hai
- Duplicate Publish blocked, Unpublish nahi hoga MVP me

### 505 - Correction + Analysis
- Marks Correction with Reason, Original never deleted
- Analysis: Class-wise Avg, Subject-wise Avg, Top 5 Students, Fail Count

## 6. Data Models

### Exam - From 501
- name, className, academicYear, examDate, subjects [{subject, totalMarks}], status (Draft / Published)

### Marks - From 502
- examId, studentId, subject, marksObtained, totalMarks, enteredBy, enteredAt

### Result - From 503
- Calculated from Marks, no separate manual entry, or Result cache: examId, studentId, totalObtained, totalMarks, percentage, grade, result (Pass / Fail), rank

### ResultNotification - From 504
- examId, studentId, message, channel=WhatsApp, status, sentAt, sentBy

### Correction - From 505
- Part of Marks with type=correction, linkedMarksId, reason
- No delete, only correction entry

### Rules
- Student / Fee / Attendance / Teacher models ko mat badlo
- Marks row ko kabhi Delete mat karo, sirf Correction karo
- Ek Student ke ek Exam ke ek Subject me ek hi Marks entry (plus correction)

## 7. APIs - Summary

### 501
- POST /api/exams
- GET /api/exams?class=&year=
- GET /api/exams/:id
- PUT /api/exams/:id

### 502
- GET /api/exams/:id/marks?studentId=
- POST /api/exams/:id/marks
- PUT /api/exams/:id/marks/:marksId - Only for correction flow, not direct edit

### 503
- GET /api/exams/:id/result?studentId=
- GET /api/exams/:id/report-card/:studentId
- GET /api/exams/:id/result/class-wise

### 504
- POST /api/exams/:id/publish
- POST /api/exams/:id/notify/:studentId
- POST /api/exams/:id/notify/bulk
- GET /api/exams/:id/notify/history?studentId=

### 505
- POST /api/exams/marks/correction
- GET /api/exams/:id/analysis
- GET /api/exams/marks/ledger?studentId=&examId=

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
- 05-skills/skill-exam/SKILL.md - For 501 to 505
- 05-skills/skill-notification/SKILL.md - For 504

## 10. Stories + Evals - File Paths
- Stories: 02-product/stories/STORY-501-exam-setup.md, STORY-502-marks-entry.md, STORY-503-result-report-card.md, STORY-504-result-publish.md, STORY-505-marks-correction.md
- Evals: 09-evals/epic05/golden-tests-STORY-501.md, 502.md, 503.md, 504.md, 505.md
- Tasks: TASK-501, TASK-502, TASK-503, TASK-504, TASK-505 prompts - one by one

## 11. Out of Scope - Epic 05 Me Nahi
- Online Exam / MCQ Test - Nahi, sirf Offline Exam ke Marks
- Real WhatsApp API - MVP me Mock / Log only
- SMS / Email - Nahi
- Auto Rank across School - Class-wise Rank hi, School-wise Rank future

## 12. Definition of Done - Epic 05 Complete Tabhi Hoga Jab
- [ ] 501, 502, 503, 504, 505 sab develop me Merge ho gaye
- [ ] Har Story ka Eval Pass hai
- [ ] Har Story ka PR develop ko hai, main ko nahi
- [ ] Koi Hardcoded data nahi hai, sab DB se hai
- [ ] Koi Failed to fetch nahi hai
- [ ] UI 11-design V2 ke hisab se Premium hai
- [ ] Marks Delete kabhi nahi hota, sirf Correction hota hai
- [ ] Grade / % Calculation sahi hai

## 13. Next Epic After This
- Epic 06 - Dashboard + Notice / Homework
- Decision pending - Team Lead will decide after Epic 05 complete
