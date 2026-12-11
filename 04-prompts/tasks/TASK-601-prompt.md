# TASK-601 - Admin Dashboard + Stats

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-601-dashboard.md
2. 05-skills/skill-dashboard/SKILL.md
3. 09-evals/epic06/golden-tests-STORY-601.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/students/, fees/, attendance/, teachers/, exams/ - REUSE, do not recreate

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-601-dashboard
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Dashboard Page - client/src/pages/Dashboard.jsx
- Stats Cards: Total Students, Present Today, Fees Collected Today, Total Teachers, Present Teachers, Pending Fees, Avg Attendance %
- All Stats DB se aane chahiye, hardcoded nahi
- Recent Lists: Recent Admissions (5), Recent Fee Payments (5), Recent Absent (5), Upcoming Exams (5)
- Charts: Fees Last 7 Days Bar, Attendance Last 7 Days Line - Simple, Recharts allowed
- Date Filter: Today / Last 7 Days / Last 30 Days
- Click Card -> Goes to that Page

### 2. API - server/features/dashboard/
- GET /api/dashboard/summary?date=
- GET /api/dashboard/recent?limit=5
- GET /api/dashboard/charts?days=7

### 3. Model
- No new model - calculate from Student, FeePayment, Attendance, TeacherAttendance, Exam
- Do NOT modify existing models

### 4. Service + Component
- client/src/services/dashboardService.js - Add getDashboardSummary(), getRecent(), getCharts()
- client/src/components/StatsCard.jsx

## Guardrails
1. Stats hardcode mat karo, sab DB se aana chahiye
2. public/ me file mat banao, Colors 11-design V2 ke hi use karo - Primary Blue #1E40AF, Sidebar 260px, Topbar 64px, Card Radius 16px
3. Heavy chart library mat jodo, simple Recharts ya div bars hi kaafi hai
4. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards upar with Icons, Charts beech me, Recent Lists neeche
- Mobile 1 Column, Desktop 2-3 Column

## Eval - Must Pass Before Commit
Run 09-evals/epic06/golden-tests-STORY-601.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-601] Admin Dashboard + Stats
- Push: git push -u origin feature/STORY-601-dashboard
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
