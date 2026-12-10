# TASK-305 - Attendance Correction + Audit

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-305-attendance-correction.md
2. 05-skills/skill-attendance/SKILL.md
3. 09-evals/epic03/golden-tests-STORY-305.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/attendance/attendance-model.js, client/src/services/attendanceService.js - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-305-attendance-correction
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Ledger Page - client/src/pages/AttendanceLedger.jsx
- Search student by Naam / Admission No
- Show: Student Naam, Class, Total Days, Present, Absent, % 
- Ledger Table date-wise: Date | Original Status | New Status | Type (Original / Correction) | Reason | Corrected By | Date
- Both Original + Correction show, Original never hidden

### 2. Correction Form
- Original Date, Original Status (auto), New Status (Present / Absent / Late / Leave), Reason (Required), Correction Button
- Reason empty -> Error "Reason required for correction"
- Correction creates NEW Attendance entry with type=correction, linkedAttendanceId, reason
- Original NEVER deleted, NEVER edited

### 3. API - server/features/attendance/
- GET /api/attendance/ledger?studentId=
- POST /api/attendance/correction
- GET /api/attendance/correction/history?studentId=

### 4. Service + Component
- client/src/services/attendanceService.js - Add getLedger(), createCorrection()
- client/src/components/LedgerRow.jsx - Reuse if exists from 205, else create

## Guardrails
1. Attendance Delete NOT allowed - only Correction Entry
2. Original Attendance row ko kabhi Delete / Edit mat karo
3. Correction bina Reason ke mat bhejo
4. Student model ko mat badlo
5. public/ me file mat banao, Colors 11-design V2 ke hi use karo - Primary Blue #1E40AF
6. Hardcoded data mat dalo, Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Days, Present, Absent, % 
- Correction Button Orange, Ledger Table Header bg-slate-50

## Eval - Must Pass Before Commit
Run 09-evals/epic03/golden-tests-STORY-305.md and report Pass/Fail for each of 7 tests. If ANY fails, fix and re-test.

## Commit + PR
- Commit: [STORY-305] Attendance Correction + Audit
- Push: git push -u origin feature/STORY-305-attendance-correction
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
