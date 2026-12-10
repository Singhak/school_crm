# STORY-301 - Mark Daily Attendance
## Epic 03 - Attendance

### As a
Teacher

### I Want
To mark daily attendance class-wise, so that school knows who came and who was absent.

### So That
- Daily record is saved
- Absent list is ready for alert
- Monthly % can be calculated

## Acceptance Criteria
1. Select Class + Date, Student List shows all students of that Class
2. Each student row: Naam, Admission No, Status Buttons - Present / Absent / Late
3. Default all Present, Teacher changes Absent / Late where needed
4. Save Button -> All Attendance saved in one go
5. Duplicate blocked: Same Class + Same Date dobara mark karne par Error: "Is Class ki Attendance aaj ho chuki hai"
6. Future Date blocked: Error: "Future date par Attendance nahi mark kar sakte"
7. After save, Success Green: "Attendance save ho gayi", List shows Saved status
8. If Class has no students, Empty State: Icon + "Is Class me koi Student nahi hai"

## Out of Scope
- Report - STORY-302
- Absent Alert - STORY-303
- Leave - STORY-304
- Correction - STORY-305

## Data Model
- New: Attendance - studentId, className, date, status, markedBy, markedAt
- Do NOT modify Student model
- Migration: server/migrations/008-create-attendance.js

## UI
- File: client/src/pages/AttendanceMark.jsx
- Component: client/src/components/AttendanceCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- GET /api/attendance?class=&date=
- POST /api/attendance/mark
- GET /api/attendance/class-list?class=
