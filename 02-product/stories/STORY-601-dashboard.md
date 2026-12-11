# STORY-601 - Admin Dashboard + Stats
## Epic 06 - Dashboard

### As a
Principal / Admin

### I Want
To see all important stats on one Dashboard, so I don't need to open every page.

### So That
- Daily collection, attendance, teachers visible at once
- Recent activities visible
- Trends visible

## Acceptance Criteria
1. Stats Cards: Total Students, Present Today, Fees Collected Today, Total Teachers, Present Teachers, Pending Fees, Avg Attendance %
2. All Stats must come from DB, NOT hardcoded
3. Recent Lists: Recent Admissions (5), Recent Fee Payments (5), Recent Absent (5), Upcoming Exams (5)
4. Charts: Fees Collection Last 7 Days (Bar), Attendance Last 7 Days (Line) - Simple, no heavy library, Recharts allowed, custom div bars also allowed
5. Date Filter: Today / Last 7 Days / Last 30 Days - Stats update on filter
6. Click on Card -> Goes to that Page (e.g. Present Today -> Attendance Page)
7. Empty State: If no data, Icon + "Abhi koi data nahi hai"

## Out of Scope
- Notice - STORY-602
- Homework - STORY-603, 604
- Correction - STORY-605

## Data Model
- No new model - calculate from Student, FeePayment, Attendance, TeacherAttendance, Exam
- Do NOT modify existing models

## UI
- File: client/src/pages/Dashboard.jsx
- Component: client/src/components/StatsCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- GET /api/dashboard/summary?date=
- GET /api/dashboard/recent?limit=5
- GET /api/dashboard/charts?days=7
