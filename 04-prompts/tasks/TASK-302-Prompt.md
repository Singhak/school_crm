# TASK-302 - Attendance Report + Monthly Summary

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-302-attendance-report.md
2. 05-skills/skill-attendance/SKILL.md
3. 09-evals/epic03/golden-tests-STORY-302.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/attendance/attendance-model.js from 301 - REUSE, do not recreate

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-302-attendance-report
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Report Page - client/src/pages/AttendanceReport.jsx
- Summary Cards: Total Students, Present Today, Absent Today, Average % This Month
- Filters: Class, Month, From / To - default Current Month
- Student-wise Table: Naam, Class, Total Days, Present, Absent, Late, Leave, % - % = Present / Total * 100
- Class-wise Table: Each Class - Total Students, Avg %
- Daily List: Date, Student, Status
- Low Attendance: % < 75% Row Red me

### 2. API - server/features/attendance/
- GET /api/attendance/report/summary?class=&month=
- GET /api/attendance/report/student-wise?studentId=&month=
- GET /api/attendance/report/class-wise?month=
- GET /api/attendance/report/daily?date=&class=

### 3. Model
- No new model - calculate from Attendance + Leave
- Do NOT modify Student / Attendance models

### 4. Service + Component
- client/src/services/attendanceService.js - Add getReportSummary(), getStudentWise(), getClassWise()
- client/src/components/ReportCard.jsx

## Guardrails
1. No new model banao
2. % Calculation galat mat karo - Present / Total * 100
3. public/ me file mat banao
4. Colors 11-design V2 ke hi use karo - Primary Blue #1E40AF, Sidebar 260px, Topbar 64px, Card Radius 16px
5. Hardcoded data mat dalo
6. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards upar with Icons, Table Header bg-slate-50
- Mobile 1 Column, Desktop 2 Column, Label upar, Error neeche Red me

## Eval - Must Pass Before Commit
Run 09-evals/epic03/golden-tests-STORY-302.md and report Pass/Fail for each of 8 tests. If ANY fails, fix and re-test.

## Commit + PR
- Commit: [STORY-302] Attendance Report + Monthly Summary
- Push: git push -u origin feature/STORY-302-attendance-report
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
