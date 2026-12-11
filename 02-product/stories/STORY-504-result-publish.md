# STORY-504 - Result Publish + Parent Notification
## Epic 05 - Exam

### As a
School Admin

### I Want
To publish Result and send WhatsApp to Parents, so Parent ko pata chale Result aa gaya hai.

### So That
- Parent ko school aane ki zarurat na pade
- Result Publish ke baad hi dikhe, pehle nahi
- Duplicate Publish / Notification na jaye

## Acceptance Criteria
1. Publish Button: Exam ke Result Page par Publish Button, Click karne par Confirm: "Kya aap Result Publish karna chahte hain?"
2. Publish ke baad Exam Status Draft -> Published, Publish Button Disable + "Published" dikhe
3. Duplicate Publish blocked: Dobara Publish karne par Error: "Result pehle se Published hai"
4. Publish ke baad Marks Entry blocked (502 ka rule)
5. Notification List: Published Exam ke sab Students, Har Row me Naam, Class, Mobile, Last Notification Date, Notify Button
6. Single Notify: Button -> WhatsApp Alert sent (MVP: Log + DB Save, no real WhatsApp API), Button Disable + "Notify kar diya"
7. Duplicate Notification same Exam same Student -> Error: "Is Exam ka Notification pehle hi bheja gaya hai"
8. Bulk Notify: Max 50 at a time
9. Message Template: Namaste, {Parent Naam} ji, {Student Naam} ka {Exam Naam} ka Result aa gaya hai. Total: {Total}/{TotalMarks}, %: {Percentage}%, Grade: {Grade}, Result: {Pass/Fail} - {School Naam}

## Out of Scope
- Real WhatsApp API - separate task later
- SMS / Email - not in MVP
- Unpublish - not in MVP

## Data Model
- Uses Exam + Marks + Result from 501, 502, 503
- New: ResultNotification - examId, studentId, message, channel=WhatsApp, status, sentAt, sentBy
- Do NOT modify Exam / Marks / Student models

## UI
- File: client/src/pages/ResultList.jsx (Publish Button), client/src/pages/ResultNotify.jsx
- Component: client/src/components/ResultNotifyCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/exams/:id/publish
- POST /api/exams/:id/notify/:studentId
- POST /api/exams/:id/notify/bulk
- GET /api/exams/:id/notify/history?studentId=
