# TASK-505 - Marks Correction + Audit + Analysis

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-505-marks-correction.md
2. 05-skills/skill-exam/SKILL.md
3. 09-evals/epic05/golden-tests-STORY-505.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/exams/marks-model.js, exam-model.js - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-505-marks-correction
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Analysis Page - client/src/pages/ExamAnalysis.jsx
- Filter Exam + Class
- Analysis Cards: Class Avg %, Subject-wise Avg, Top 5 Students, Fail Count
- Subject Table: Subject, Avg Marks, Pass %, Fail Count
- Top 5: Naam, Total, %, Grade

### 2. Ledger Page - client/src/pages/MarksLedger.jsx
- Search Student + Exam, Ledger Table date-wise: Date | Subject | Original Marks | New Marks | Type (Original / Correction) | Reason | Corrected By

### 3. Correction Form
- Exam Select, Student Select, Subject Select, Original Marks (auto), New Marks, Reason Required, Correction Button
- Reason empty -> Error "Reason required for correction"
- New Marks Validation: 0 se Total Marks ke beech me hi
- Correction creates NEW Marks entry with type=correction, linkedMarksId, reason
- Original NEVER deleted, NEVER edited
- After correction, Result / % / Grade / Rank auto update ho

### 4. API - server/features/exams/
- POST /api/exams/marks/correction
- GET /api/exams/:id/analysis
- GET /api/exams/marks/ledger?studentId=&examId=

### 5. Service + Component
- client/src/services/examService.js - Add getAnalysis(), getMarksLedger(), createMarksCorrection()
- client/src/components/LedgerRow.jsx - Reuse if exists

## Guardrails
1. Marks Delete NOT allowed - only Correction Entry
2. Original Marks row ko kabhi Delete / Edit mat karo
3. Correction bina Reason ke mat bhejo
4. Student / Exam models ko mat badlo
5. public/ me file mat banao, Colors 11-design V2 ke hi use karo - Primary Blue #1E40AF
6. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards with Icons, Ledger Table Header bg-slate-50, Correction Button Orange

## Eval - Must Pass Before Commit
Run 09-evals/epic05/golden-tests-STORY-505.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-505] Marks Correction + Audit + Analysis
- Push: git push -u origin feature/STORY-505-marks-correction
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
