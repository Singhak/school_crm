# EPIC-06 - Dashboard + Notice / Homework
## School CRM - Epic 06

### Epic ID
EPIC-06

### Status
Not Started - 601 to 605 Pending

### Owner
Team Lead - Anil Singh

### Target School
200-1500 students, Hindi + English Medium, Private School

---

## 1. Problem
School me sab kuch alag-alag jagah hai.
- Principal ko pata nahi chalta aaj kitne Student aaye, kitni Fees aayi, kitne Teacher aaye
- Notice White Board par lagta hai, jo absent hai usko pata nahi chalta
- Homework Copy me likha jaata hai, jo bhool gaya usko pata nahi chalta
- Homework check hua ya nahi, pata nahi chalta

## 2. Goal
Ek hi Dashboard par sab dikhe, Notice + Homework ek jagah manage ho.
- Principal ko ek Page par sab Stats dikhen
- Notice ek baar banao, sab Class ko dikhe, Parent ko WhatsApp jaye
- Homework Teacher dega, Student / Parent dekhega, Submit karega, Teacher check karega
- Galat Notice / Homework Correction se thik ho, Delete na ho

## 3. Users
- Admin / Principal - Dashboard dekhega, Notice banayega
- Teacher - Homework dega, Homework check karega
- Parent / Student - Notice dekhega, Homework dekhega, Submit karega

## 4. Stories In This Epic

| Story | Title | Status | Skill | Eval |
|---|---|---|---|---|
| STORY-601 | Admin Dashboard + Stats | Pending | skill-dashboard | golden-tests-STORY-601.md |
| STORY-602 | Notice Board + Announcement | Pending | skill-dashboard | golden-tests-STORY-602.md |
| STORY-603 | Homework Assign + View | Pending | skill-dashboard | golden-tests-STORY-603.md |
| STORY-604 | Homework Submit + Teacher Check | Pending | skill-dashboard | golden-tests-STORY-604.md |
| STORY-605 | Notice / Homework Correction + Notification | Pending | skill-dashboard + skill-notification | golden-tests-STORY-605.md |

### Story Order - Run One By One
```
601 Dashboard -> 602 Notice -> 603 Homework Assign -> 604 Homework Submit + Check -> 605 Correction + Notification
```
- Ek time par ek Developer, ek Story, ek Task
- Har Story: Branch from develop -> Eval Pass -> Commit -> PR to develop -> Merge
- Agli Story tabhi shuru karo jab pichhli Merge ho gayi ho

## 5. Features - Summary

### 601 - Dashboard
- Stats Cards: Total Students, Present Today, Fees Collected Today, Total Teachers, Present Teachers, Pending Fees, Avg Attendance %
- Recent Lists: Recent Admissions, Recent Fees, Recent Absent, Upcoming Exams
- Charts: Fees Collection Last 7 Days, Attendance Last 7 Days (Simple Bar / Line, no heavy library)

### 602 - Notice Board
- Notice banao: Title, Message, Class (All / Specific), Date, Priority - Normal / Important
- Notice List: Sabko dikhe, Filter Class, Priority
- Important Notice Top par, Red Border

### 603 - Homework Assign + View
- Teacher Homework dega: Class, Subject, Title, Description, Due Date, Attachment Link (optional)
- Student / Parent Homework dekhega: Class-wise, Due Date-wise
- Homework List: Pending, Submitted, Checked

### 604 - Homework Submit + Check
- Student Homework Submit karega: Text / Link, Submit Date
- Teacher Check karega: Checked / Pending, Remark, Marks (optional)
- Submit ke baad Edit nahi hoga, Teacher Check ke baad Submit nahi hoga

### 605 - Correction + Notification
- Notice / Homework Correction with Reason, Original never deleted
- Notice Publish par WhatsApp Notification Parent ko (MVP: Log + DB Save)
- Homework Due Date par Reminder

## 6. Data Models

### Notice - From 602
- title, message, className (All / Specific), publishDate, priority, createdBy, status (Active / Inactive)

### Homework - From 603
- className, subject, title, description, dueDate, attachmentLink, assignedBy, status (Active / Inactive)

### HomeworkSubmission - From 604
- homeworkId, studentId, submitText, submitLink, submittedAt, status (Submitted / Checked), remark, marks

### Notification - From 605
- type (Notice / Homework), refId, studentId, message, channel=WhatsApp, status, sentAt, sentBy

### Correction - From 605
- Part of Notice / Homework with type=correction, linkedId, reason
- No delete, only correction entry + Inactive

### Rules
- Student / Fee / Attendance / Teacher / Exam models ko mat badlo
- Notice / Homework ko kabhi Delete mat karo, sirf Inactive karo ya Correction karo
- Ek Student ka ek Homework par ek hi Submission

## 7. APIs - Summary

### 601
- GET /api/dashboard/summary?date=
- GET /api/dashboard/recent?limit=5
- GET /api/dashboard/charts?days=7

### 602
- POST /api/notices
- GET /api/notices?class=&priority=
- GET /api/notices/:id
- PUT /api/notices/:id

### 603
- POST /api/homework
- GET /api/homework?class=&subject=&status=
- GET /api/homework/:id

### 604
- POST /api/homework/:id/submit
- GET /api/homework/:id/submissions?studentId=
- PUT /api/homework/submission/:id/check

### 605
- POST /api/notices/correction
- POST /api/homework/correction
- POST /api/notices/:id/notify
- POST /api/homework/:id/notify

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
- 05-skills/skill-dashboard/SKILL.md - For 601 to 605
- 05-skills/skill-notification/SKILL.md - For 605

## 10. Stories + Evals - File Paths
- Stories: 02-product/stories/STORY-601-dashboard.md, STORY-602-notice-board.md, STORY-603-homework-assign.md, STORY-604-homework-submit.md, STORY-605-correction-notification.md
- Evals: 09-evals/epic06/golden-tests-STORY-601.md, 602.md, 603.md, 604.md, 605.md
- Tasks: TASK-601, TASK-602, TASK-603, TASK-604, TASK-605 prompts - one by one

## 11. Out of Scope - Epic 06 Me Nahi
- Real WhatsApp API - MVP me Mock / Log only
- File Upload - Nahi, sirf Link, Upload alag Epic
- Online Class / Video - Nahi
- Parent App - Epic 07 me, abhi Web hi

## 12. Definition of Done - Epic 06 Complete Tabhi Hoga Jab
- [ ] 601, 602, 603, 604, 605 sab develop me Merge ho gaye
- [ ] Har Story ka Eval Pass hai
- [ ] Har Story ka PR develop ko hai, main ko nahi
- [ ] Koi Hardcoded data nahi hai, sab DB se hai
- [ ] Koi Failed to fetch nahi hai
- [ ] UI 11-design V2 ke hisab se Premium hai
- [ ] Notice / Homework Delete kabhi nahi hota, sirf Inactive / Correction hota hai

## 13. Next Epic After This
- Epic 07 - Parent Portal / PWA App
- Decision pending - Team Lead will decide after Epic 06 complete
