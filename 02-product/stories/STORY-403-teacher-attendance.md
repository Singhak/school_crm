# STORY-403 - Teacher Attendance Mark
## Epic 04 - Teacher

### As a
School Admin

### I Want
To mark daily Teacher Attendance, so school knows which Teacher came.

### So That
- Daily Teacher record is saved
- Absent Teacher ka Timetable adjust kar sakte hain
- Monthly Teacher % nikal sakte hain

## Acceptance Criteria
1. Select Date, Teacher List shows all Active Teachers only, Inactive NOT show
2. Each Row: Teacher Naam, Subjects, Status Buttons - Present / Absent / Late
3. Default all Present, Admin changes Absent / Late where needed
4. Save Button -> All Attendance saved in one go
5. Duplicate blocked: Same Date dobara mark karne par Error: "Aaj ki Teacher Attendance ho chuki hai"
6. Future Date blocked: Error: "Future date par Attendance nahi mark kar sakte"
7. After save, Success Green: "Teacher Attendance save ho gayi"
8. Leave wale Teacher ka Status auto Leave dikhe (agar 404 se Leave Approved hai toh)

## Out of Scope
- Teacher Profile - STORY-401
- Assign - STORY-402
- Leave Apply - STORY-404
- Correction - STORY-405

## Data Model
- New: TeacherAttendance - teacherId, date, status, markedBy, markedAt
- Uses Teacher from 401, do NOT modify Teacher model
- Migration: server/migrations/013-create-teacher-attendance.js

## UI
- File: client/src/pages/TeacherAttendance.jsx
- Component: client/src/components/TeacherAttendanceCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- GET /api/teachers/attendance?date=
- POST /api/teachers/attendance/mark
