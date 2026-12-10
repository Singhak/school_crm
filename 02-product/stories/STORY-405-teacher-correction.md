# STORY-405 - Teacher Correction + Audit + Report
## Epic 04 - Teacher

### As a
School Admin / Principal

### I Want
To see Teacher Report and correct wrong Teacher entry without deleting it, so audit remains.

### So That
- Daily Teacher summary dikhe
- Wrong Attendance / Profile Correction se thik ho
- History rahe

## Acceptance Criteria
1. Report Cards: Total Teachers, Present Today, Absent Today, On Leave Today, Inactive Teachers
2. Filter: Date, Subject
3. Ledger Page: For a Teacher, show all Attendance date-wise, with Original + Correction entries
4. Correction Form: Original Date, Original Status, New Status, Reason (Required), Correction Button
5. Reason empty -> Error: "Reason required for correction"
6. Correction creates NEW entry with type=correction, linkedId, reason
7. Original NEVER deleted, NEVER edited - both show in Ledger
8. After correction, Report % updates correctly
9. Teacher Delete NOT allowed - only Inactive / Correction

## Out of Scope
- Payroll - Nahi
- Teacher Profile Add - STORY-401

## Data Model
- Uses Teacher, TeacherAttendance from 401, 403, no new model needed, or Correction as part of TeacherAttendance
- Do NOT modify Student / Fee / Attendance models, do NOT delete Teacher rows
- Migration: server/migrations/015-add-teacher-correction.js if needed

## UI
- File: client/src/pages/TeacherLedger.jsx, client/src/pages/TeacherReport.jsx
- Component: client/src/components/LedgerRow.jsx (reuse)
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- GET /api/teachers/report/summary?date=
- GET /api/teachers/ledger?teacherId=
- POST /api/teachers/correction
- GET /api/teachers/correction/history?teacherId=
