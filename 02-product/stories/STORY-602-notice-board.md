# STORY-602 - Notice Board + Announcement
## Epic 06 - Dashboard

### As a
School Admin

### I Want
To create Notice for All or Specific Class, so everyone sees it.

### So That
- Notice Board par sabko dikhe
- Important Notice miss na ho
- Absent wale ko bhi pata chale

## Acceptance Criteria
1. Create Notice Form: Title (Required), Message (Required), Class - All / Specific Class, Publish Date, Priority - Normal / Important
2. Title / Message empty -> Error: "Title / Message required hai"
3. Notice List: Sab Notice dikhen, Filter by Class, Priority
4. Important Notice: Top par dikhe, Red Border + Important Badge
5. Notice Detail: Title, Message, Class, Date, Priority, Created By
6. Inactive: Notice ko Inactive kar sakte hain, Delete nahi kar sakte
7. Empty State: Icon + "Koi Notice nahi hai" + Create Notice Button

## Out of Scope
- Dashboard Stats - STORY-601
- Homework - STORY-603
- Notification WhatsApp - STORY-605 (is story me sirf Notice Board, WhatsApp nahi)

## Data Model
- New: Notice - title, message, className, publishDate, priority, createdBy, status
- Do NOT modify Student / Fee / Attendance / Teacher / Exam models
- Migration: server/migrations/019-create-notice.js

## UI
- File: client/src/pages/NoticeList.jsx
- Component: client/src/components/NoticeCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/notices
- GET /api/notices?class=&priority=
- GET /api/notices/:id
- PUT /api/notices/:id
