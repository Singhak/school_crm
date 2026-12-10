# STORY-302 - Attendance Report + Monthly Summary
## Epic 03 - Attendance

### As a
Principal / Admin

### I Want
To see monthly attendance report class-wise and student-wise, so I can track regularity.

### So That
- Low attendance students are visible
- Class-wise % is visible
- Monthly register is ready

## Acceptance Criteria
1. Summary Cards: Total Students, Present Today, Absent Today, Average % This Month
2. Filters: Class, Month, From / To Date - default Current Month
3. Student-wise Table: Naam, Class, Total Days, Present, Absent, Late, Leave, % - % = Present / Total * 100
4. Class-wise Table: Each Class - Total Students, Avg %
5. Daily List: Date, Student, Status
6. Low Attendance Highlight: % < 75% wale Row Red me
7. No new model, report calculated from Attendance + Leave

## Out of Scope
- Mark Attendance - STORY-301
- Absent Alert - STORY-303
- Export to Excel - Future

## Data Model
- No new model, calculate from Attendance + Leave
- Do NOT modify Student / Attendance models

## UI
- File: client/src/pages/AttendanceReport.jsx
- Component: client/src/components/ReportCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- GET /api/attendance/report/summary?class=&month=
- GET /api/attendance/report/student-wise?studentId=&month=
- GET /api/attendance/report/class-wise?month=
- GET /api/attendance/report/daily?date=&class=
