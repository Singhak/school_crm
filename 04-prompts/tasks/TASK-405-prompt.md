# TASK-405 - Teacher Correction + Audit + Report

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-405-teacher-correction.md
2. 05-skills/skill-teacher/SKILL.md
3. 09-evals/epic04/golden-tests-STORY-405.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/teachers/teacher-model.js, teacher-attendance-model.js - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-405-teacher-correction
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Report Page - client/src/pages/TeacherReport.jsx
- Report Cards: Total Teachers, Present Today, Absent Today, On Leave Today, Inactive Teachers
- Filter: Date, Subject

### 2. Ledger Page - client/src/pages/TeacherLedger.jsx
- Search Teacher by Naam
- Show: Teacher Naam, Subjects, Total Days, Present, Absent, %
- Ledger Table date-wise: Date | Original Status | New Status | Type (Original / Correction) | Reason | Corrected By

### 3. Correction Form
- Original Date, Original Status (auto), New Status (Present / Absent / Late / Leave), Reason Required, Correction Button
- Reason empty -> Error "Reason required for correction"
- Correction creates NEW entry with type=correction, linkedId, reason
- Original NEVER deleted, NEVER edited

### 4. API - server/features/teachers/
- GET /api/teachers/report/summary?date=
- GET /api/teachers/ledger?teacherId=
- POST /api/teachers/correction
- GET /api/teachers/correction/history?teacherId=

### 5. Service + Component
- client/src/services/teacherService.js - Add getTeacherReport(), getTeacherLedger(), createTeacherCorrection()
- client/src/components/LedgerRow.jsx - Reuse if exists

## Guardrails
1. Teacher Delete NOT allowed - only Inactive / Correction
2. Original Attendance row ko kabhi Delete / Edit mat karo
3. Correction bina Reason ke mat bhejo
4. Student / Fee / Attendance models ko mat badlo
5. public/ me file mat banao, Colors 11-design V2 ke hi use karo - Primary Blue #1E40AF
6. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards with Icons, Ledger Table Header bg-slate-50, Correction Button Orange

## Eval - Must Pass Before Commit
Run 09-evals/epic04/golden-tests-STORY-405.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-405] Teacher Correction + Audit + Report
- Push: git push -u origin feature/STORY-405-teacher-correction
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
