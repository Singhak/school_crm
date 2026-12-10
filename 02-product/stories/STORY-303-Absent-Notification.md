# STORY-303 - Absent Notification - WhatsApp
## Epic 03 - Attendance

### As a
School Admin

### I Want
To send WhatsApp alert to parents of absent students, so parents know their child did not come.

### So That
- Parent is informed same day
- No need to call everyone
- Duplicate alert does not go

## Acceptance Criteria
1. Absent List: Today / Selected Date ke Absent students only, Present wale NOT show
2. Each Row: Student Naam, Class, Mobile, Date, Last Alert Date
3. Single Alert: Button -> Alert sent (MVP: Log + DB Save, no real WhatsApp API), Button Disable + "Alert bhej diya"
4. Duplicate Protection: Same student same day 2nd alert -> Error: "Aaj Alert pehle hi bheja gaya hai"
5. Bulk Alert: Max 50 at a time, each gets DB entry
6. History shows when alert was sent

## Out of Scope
- Real WhatsApp API - separate task later
- SMS / Email - not in MVP
- Auto scheduler - manual only

## Data Model
- Uses Attendance from 301
- New: AttendanceReminder - studentId, attendanceId, date, message, channel=WhatsApp, status, sentAt, sentBy
- Do NOT modify Student / Attendance models

## UI
- File: client/src/pages/AbsentList.jsx
- Component: client/src/components/AbsentCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium
- Message Template: Namaste, {Parent Naam} ji, {Student Naam} (Class {Class}) aaj {Date} ko School nahi aaya hai. Kripya batayein, kya wajah hai? - {School Naam}

## API
- GET /api/attendance/absent?date=&class=
- POST /api/attendance/notify/:studentId
- POST /api/attendance/notify/bulk
- GET /api/attendance/notify/history?studentId=
