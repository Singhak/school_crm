# SKILL: skill-dashboard
## Dashboard + Notice / Homework - School CRM MVP

> Ye Skill STORY-601 to STORY-605 ke liye hai.
> MVP me Dashboard, Notice, Homework hoga. File Upload nahi, sirf Link.

## 1. Purpose
Ek Dashboard par sab Stats dikhana, Notice sabko batana, Homework dena / lena / check karna.

## 2. Data Models

### Notice - server/features/dashboard/notice-model.js
- title: String - Required
- message: String - Required
- className: String - All / Specific Class
- publishDate: Date
- priority: String - Normal / Important
- createdBy: String
- status: String - Active / Inactive

### Homework - server/features/dashboard/homework-model.js
- className: String, subject: String - Required
- title: String, description: String - Required
- dueDate: Date - Required, Future date hi hona chahiye
- attachmentLink: String - Optional, sirf Link, File Upload nahi
- assignedBy: String, status: Active / Inactive

### HomeworkSubmission - server/features/dashboard/homework-submission-model.js
- homeworkId: ObjectId, studentId: ObjectId
- submitText: String, submitLink: String
- submittedAt: Date
- status: String - Submitted / Checked
- remark: String, marks: Number - Optional, Teacher Check ke baad

### Notification - server/features/dashboard/notification-model.js
- type: Notice / Homework, refId: ObjectId, studentId: ObjectId
- message: String, channel=WhatsApp, status, sentAt, sentBy

### Correction
- Notice / Homework me hi correction entry, type=correction, linkedId, reason

## 3. Business Rules - Guardrails
1. Notice / Homework Delete kabhi mat karo, sirf Inactive karo ya Correction karo
2. Homework Due Date Past me mat rakho - Error: "Due Date aaj se aage honi chahiye"
3. Ek Student ka ek Homework par ek hi Submission - Duplicate mat banao
4. Submit ke baad Student Edit nahi kar sakta, Teacher Check ke baad Submit nahi hoga
5. Correction bina Reason ke mat karo
6. Student / Fee / Attendance / Teacher / Exam models ko mat badlo
7. MVP me File Upload mat jodo, sirf Link rakho
8. MVP me Real WhatsApp API mat jodo, Log + DB Save karo
9. Bulk Notification me 50 se zyada mat bhejo
10. Dashboard ke Stats hamesha DB se aane chahiye, hardcoded nahi

## 4. API Pattern
- GET /api/dashboard/summary?date=, GET /api/dashboard/recent, GET /api/dashboard/charts?days=7
- POST /api/notices, GET /api/notices?class=&priority=
- POST /api/homework, GET /api/homework?class=&subject=
- POST /api/homework/:id/submit, PUT /api/homework/submission/:id/check
- POST /api/notices/correction, POST /api/homework/correction
- Response: Success { success: true, data: {...} } / Error { success: false, message: "..." }

## 5. WhatsApp Templates

### Notice
```
Namaste, {Parent Naam} ji,
School Notice: {Title}
{Message}
- {School Naam}
```

### Homework
```
Namaste, {Parent Naam} ji,
{Student Naam} (Class {Class}) ko Homework mila hai:
{Subject} - {Title}, Due Date: {DueDate}
- {School Naam}
```

## 6. UI Pattern - 11-design V2
- Stack: React + Tailwind, client/ me, public/ me nahi
- Files:
  - client/src/pages/Dashboard.jsx
  - client/src/pages/NoticeList.jsx
  - client/src/pages/HomeworkList.jsx
  - client/src/pages/HomeworkDetail.jsx
  - client/src/components/NoticeCard.jsx, HomeworkCard.jsx, StatsCard.jsx
  - client/src/services/dashboardService.js + notificationService.js
- Dashboard: Stats Cards upar, Charts beech me, Recent Lists neeche
- Notice List: Important Notice Red Border, Top par, Filter Class + Priority
- Homework List: Filter Class + Subject, Status Pending / Submitted / Checked, Due Date Red agar Overdue
- Layout: Sidebar 260px + Topbar 64px, Button 44px, Input 44px, Radius 16px Card, Label upar, Error neeche Red me, Primary Blue #1E40AF
- Empty State: Icon + Title + Button

## 7. Eval - Kya Pass Hona Chahiye
- Dashboard Stats DB se aane chahiye, hardcoded nahi
- Notice / Homework Delete nahi hona chahiye
- Duplicate Submission blocked
- Due Date Past me Error
- Correction se Original Delete nahi hona chahiye
- Notification DB me Entry banni chahiye

## 8. Common Mistakes - Ye Mat Karna
- Notice / Homework Delete mat karo
- File Upload abhi mat jodo
- Dashboard Stats hardcode mat karo
- Duplicate Submission mat banao
- Real WhatsApp API abhi mat jodo
- Student ka Data Copy mat karo, sirf studentId rakho
