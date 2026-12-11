# STORY-605 - Notice / Homework Correction + Notification
## Epic 06 - Dashboard

### As a
School Admin

### I Want
To correct wrong Notice / Homework without deleting it and notify Parents, so audit rahe aur Parent ko pata chale.

### So That
- Galat Notice thik ho
- History rahe
- Parent ko WhatsApp jaye

## Acceptance Criteria
1. Correction Form: Type Select - Notice / Homework, Original Select, New Title / Message / Description, Reason (Required), Correction Button
2. Reason empty -> Error: "Reason required for correction"
3. Correction creates NEW entry with type=correction, linkedId, reason
4. Original NEVER deleted, NEVER edited - Ledger me dono dikhen
5. After correction, List me Corrected version dikhe, Original History me dikhe
6. Notification: Notice Publish / Homework Assign par WhatsApp Notification Parent ko (MVP: Log + DB Save, no real WhatsApp API), Button Disable + "Notify kar diya"
7. Duplicate Notification same Notice / Homework same Student -> Error: "Notification pehle hi bheja gaya hai"
8. Bulk Notification: Max 50 at a time
9. Message Templates: Notice + Homework wale skill-dashboard me diye hain, wahi use karo

## Out of Scope
- File Upload - Nahi, sirf Link
- Real WhatsApp API - separate task later

## Data Model
- Uses Notice + Homework from 602, 603, no new model needed for correction, or Correction as part of Notice / Homework
- New: Notification - type, refId, studentId, message, channel=WhatsApp, status, sentAt, sentBy
- Do NOT modify Student / Fee / Attendance / Teacher / Exam models, do NOT delete Notice / Homework rows

## UI
- File: client/src/pages/NoticeList.jsx (Correction Button), client/src/pages/HomeworkList.jsx (Correction Button), client/src/pages/NotificationHistory.jsx
- Component: client/src/components/LedgerRow.jsx (reuse)
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/notices/correction
- POST /api/homework/correction
- POST /api/notices/:id/notify
- POST /api/homework/:id/notify
- GET /api/notices/correction/history?refId=
