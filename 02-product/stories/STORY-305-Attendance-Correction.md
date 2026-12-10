# STORY-305 - Attendance Correction + Audit
## Epic 03 - Attendance

### As a
School Admin

### I Want
To correct a wrong attendance entry without deleting it, so audit remains.

### So That
- Wrong Present / Absent can be fixed
- History shows what was corrected, by whom, why
- Delete does not corrupt record

## Acceptance Criteria
1. Ledger Page: For a student, show all Attendance in date order, with Original + Correction entries
2. Correction Form: Original Date, Original Status, New Status, Reason (Required), Correction Button
3. Reason empty -> Error: "Reason required for correction"
4. Correction creates NEW Attendance entry with type=correction, linkedAttendanceId, reason
5. Original Attendance NEVER deleted, NEVER edited - both show in Ledger
6. After correction, Report % updates correctly
7. History shows who corrected, when, why

## Out of Scope
- Leave correction - handled via Leave flow
- Delete Attendance - NOT allowed

## Data Model
- Uses Attendance from 301, no new model needed, or AttendanceCorrection as part of Attendance with type=correction
- Do NOT modify Student model, do NOT delete Attendance rows
- Migration: server/migrations/010-add-attendance-correction.js if needed

## UI
- File: client/src/pages/AttendanceLedger.jsx
- Component: client/src/components/LedgerRow.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- GET /api/attendance/ledger?studentId=
- POST /api/attendance/correction
- GET /api/attendance/correction/history?studentId=
