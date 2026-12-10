# TASK-301 - Mark Daily Attendance

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-301-mark-attendance.md - Full acceptance criteria
2. 05-skills/skill-attendance/SKILL.md - Attendance rules, guardrails, UI pattern
3. 09-evals/epic03/golden-tests-STORY-301.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium, follow 100%
5. Existing code - server/features/students/ - REUSE Student model, do not recreate

If any file is missing, STOP and tell me which file is missing. Do not invent your own story.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-301-mark-attendance
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/ vanilla HTML
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Attendance Page - client/src/pages/AttendanceMark.jsx
- Select Class + Date, Student List shows all students of that Class
- Each Row: Naam, Admission No, Status Buttons - Present / Absent / Late
- Default all Present, Teacher changes where needed
- Save Button -> All Attendance saved in one go
- Empty State: Icon + "Is Class me koi Student nahi hai"

### 2. API - server/features/attendance/
- GET /api/attendance?class=&date=
- POST /api/attendance/mark
- GET /api/attendance/class-list?class=
- Response: Success { success: true, data: {...} } / Error { success: false, message: "..." }

### 3. Model
- Attendance - studentId, className, date, status, markedBy, markedAt
- Migration: server/migrations/008-create-attendance.js
- Do NOT modify Student model

### 4. Service + Component
- client/src/services/attendanceService.js - getAttendance(), markAttendance()
- client/src/components/AttendanceCard.jsx

## Guardrails
1. Duplicate: Same Class + Same Date dobara -> Error "Is Class ki Attendance aaj ho chuki hai"
2. Future date -> Error "Future date par Attendance nahi mark kar sakte"
3. Ek Student ki ek din me ek hi Attendance
4. public/ me koi file mat banao, sirf client/ + server/
5. Apne man se color mat banao - Primary Blue #1E40AF, Sidebar 260px, Topbar 64px, Card Radius 16px, Button 44px, Input 44px
6. Hardcoded data mat dalo, sab DB se aana chahiye
7. Failed to fetch nahi aana chahiye, Retry Button ke saath Error dikhao

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Top: 4 Stats Cards - Total Students, Present, Absent, Late
- Each Stats Card me Icon hona chahiye
- P Button Green, A Button Red, Late Button Orange
- Mobile 1 Column, Desktop 2 Column, Label upar, Error neeche Red me

## Eval - Must Pass Before Commit
Run 09-evals/epic03/golden-tests-STORY-301.md manually and report Pass/Fail for each of 7 tests. If ANY test fails, fix and re-test. Do NOT commit with failing eval.

## Commit + PR
- Commit: [STORY-301] Mark Daily Attendance
- Push branch: git push -u origin feature/STORY-301-mark-attendance
- PR to develop only, NOT to main
- PR description: What changed, Eval results, Screenshots, How to test
- Do NOT merge yourself, wait for reviewer approval

## Output
1. List of files created / changed
2. Eval results - Pass/Fail per test
3. Screenshots / How to test
4. PR link
