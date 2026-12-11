# SKILL: skill-exam
## Exam / Result / Report Card - School CRM MVP

> Ye Skill STORY-501 to STORY-505 ke liye hai.
> MVP me Offline Exam ke Marks honge, Online Exam nahi.

## 1. Purpose
Exam banake, Marks dalke, Result nikalke, Report Card deke, Parent ko batake, Galat Marks ko Correction se thik karna.

## 2. Data Models

### Exam - server/features/exams/exam-model.js
- name: String - Unit Test, Half Yearly, Final - Required
- className: String - Required
- academicYear: String - 2026-27
- examDate: Date
- subjects: [{subject: String, totalMarks: Number}]
- status: String - Draft / Published

### Marks - server/features/exams/marks-model.js
- examId: ObjectId - Exam se Link, Data Copy mat karo
- studentId: ObjectId - Student se Link
- subject: String
- marksObtained: Number
- totalMarks: Number
- enteredBy: String, enteredAt: Date

### Result - Calculated, not manual
- examId, studentId, totalObtained, totalMarks, percentage, grade, result (Pass / Fail), rank
- Grade Rule: >=90 A+, >=80 A, >=70 B+, >=60 B, >=50 C, >=40 D, <40 Fail
- Pass Rule: Har Subject me >=40% hona chahiye, ek me bhi fail toh Result Fail

### ResultNotification - server/features/exams/result-notification-model.js
- examId, studentId, message, channel=WhatsApp, status, sentAt, sentBy

### Correction
- Marks me hi correction entry, type=correction, linkedMarksId, reason

## 3. Business Rules - Guardrails
1. Marks Delete kabhi mat karo, sirf Correction Entry
2. Marks 0 se kam ya Total Marks se zyada mat dalo - Error: "Marks 0 se Total Marks ke beech me hone chahiye"
3. Ek Student ke ek Exam ke ek Subject me ek hi Marks entry - Duplicate mat banao
4. Result Publish ke baad Marks Entry mat karo, pehle Unpublish nahi hai MVP me, toh Publish se pehle sab Marks check karo
5. Correction bina Reason ke mat karo
6. Grade / % apne man se mat banao, fixed rule se banao
7. Student / Fee / Attendance / Teacher models ko mat badlo
8. MVP me Real WhatsApp API mat jodo, Log + DB Save karo
9. Bulk Notification me 50 se zyada mat bhejo
10. Report Card me Total / % / Grade hamesha DB se aana chahiye, hardcoded nahi

## 4. API Pattern
- POST /api/exams, GET /api/exams?class=&year=, GET /api/exams/:id
- POST /api/exams/:id/marks, GET /api/exams/:id/marks?studentId=
- GET /api/exams/:id/result?studentId=, GET /api/exams/:id/report-card/:studentId
- POST /api/exams/:id/publish, POST /api/exams/:id/notify/:studentId, /bulk
- POST /api/exams/marks/correction
- Response: Success { success: true, data: {...} } / Error { success: false, message: "..." }

## 5. WhatsApp Template - Result Publish
```
Namaste, {Parent Naam} ji,
{Student Naam} (Class {Class}) ka {Exam Naam} ka Result aa gaya hai.
Total: {TotalObtained}/{TotalMarks}, %: {Percentage}%, Grade: {Grade}, Result: {Pass/Fail}
School se Report Card le lein.
- {School Naam}
```

## 6. UI Pattern - 11-design V2
- Stack: React + Tailwind, client/ me, public/ me nahi
- Files:
  - client/src/pages/ExamList.jsx
  - client/src/pages/MarksEntry.jsx
  - client/src/pages/ResultList.jsx
  - client/src/pages/ReportCard.jsx
  - client/src/components/ExamCard.jsx, MarksRow.jsx, ReportCardView.jsx
  - client/src/services/examService.js + notificationService.js
- Exam List: Search Naam, Filter Class, Har Card me Exam Naam, Class, Date, Status, View Button
- Marks Entry: Exam Select, Class Select, Student List, Har Row me Subject-wise Marks Input, Save Button
- Report Card: Student Naam, Class, Exam, Subject Table, Total, %, Grade, Print Button
- Layout: Sidebar 260px + Topbar 64px, Button 44px, Input 44px, Radius 16px Card, Label upar, Error neeche Red me, Primary Blue #1E40AF
- Empty State: Icon + Title + Button

## 7. Eval - Kya Pass Hona Chahiye
- Duplicate Exam blocked, Duplicate Marks blocked
- Marks out of range blocked
- % / Grade calculation sahi ho
- Publish ke baad Parent ko Notification DB me bane
- Correction se Original Delete nahi hona chahiye

## 8. Common Mistakes - Ye Mat Karna
- Marks Delete mat karo
- Duplicate Marks mat banao
- Grade apne man se mat banao
- Real WhatsApp API abhi mat jodo
- Student ka Data Copy mat karo, sirf studentId rakho
- Marks ka Data save kiye bina mat chhodo
