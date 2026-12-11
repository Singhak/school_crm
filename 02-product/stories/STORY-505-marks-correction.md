# STORY-505 - Marks Correction + Audit + Analysis
## Epic 05 - Exam

### As a
School Admin / Principal

### I Want
To correct wrong Marks without deleting it and see Analysis, so audit rahe aur weak subjects pata chalen.

### So That
- Galat Marks thik ho
- History rahe kisne kab kyun thik kiya
- Class ka Average, Subject ka Average dikhe

## Acceptance Criteria
1. Analysis Cards: Class Avg %, Subject-wise Avg, Top 5 Students, Fail Count
2. Analysis: Filter by Exam + Class, Subject-wise Table: Subject, Avg Marks, Pass %, Fail Count
3. Top 5: Naam, Total, %, Grade
4. Correction Form: Exam Select, Student Select, Subject Select, Original Marks (auto), New Marks, Reason (Required), Correction Button
5. Reason empty -> Error: "Reason required for correction"
6. New Marks Validation: 0 se Total Marks ke beech me hi, warna Error
7. Correction creates NEW Marks entry with type=correction, linkedMarksId, reason
8. Original Marks NEVER deleted, NEVER edited - Ledger me dono dikhen
9. After correction, Result / % / Grade / Rank auto update ho
10. Ledger: Student + Exam wise, Original + Correction entries date-wise

## Out of Scope
- Marks Entry fresh - STORY-502
- Publish - STORY-504

## Data Model
- Uses Exam + Marks from 501, 502, no new model needed, or MarksCorrection as part of Marks with type=correction
- Do NOT modify Exam / Student models, do NOT delete Marks rows
- Migration: server/migrations/018-add-marks-correction.js if needed

## UI
- File: client/src/pages/ExamAnalysis.jsx, client/src/pages/MarksLedger.jsx
- Component: client/src/components/LedgerRow.jsx (reuse)
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/exams/marks/correction
- GET /api/exams/:id/analysis
- GET /api/exams/marks/ledger?studentId=&examId=
