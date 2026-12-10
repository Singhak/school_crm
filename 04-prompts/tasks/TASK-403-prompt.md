# TASK-403 - Teacher Attendance Mark

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-403-teacher-attendance.md
2. 05-skills/skill-teacher/SKILL.md
3. 09-evals/epic04/golden-tests-STORY-403.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/teachers/teacher-model.js - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-403-teacher-attendance
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Teacher Attendance Page - client/src/pages/TeacherAttendance.jsx
- Select Date, Teacher List shows all Active Teachers only, Inactive NOT show
- Each Row: Teacher Naam, Subjects, Status Buttons - Present / Absent / Late
- Default all Present, Admin changes where needed
- Save Button -> All Attendance saved in one go
- Leave wale Teacher ka Status auto Leave dikhe (if Leave Approved from 404 logic, for now show Leave if status Leave)

### 2. API - server/features/teachers/
- GET /api/teachers/attendance?date=
- POST /api/teachers/attendance/mark

### 3. Model
- TeacherAttendance - teacherId, date, status, markedBy, markedAt
- Migration: server/migrations/013-create-teacher-attendance.js
- Do NOT modify Teacher model

### 4. Service + Component
- client/src/services/teacherService.js - Add getTeacherAttendance(), markTeacherAttendance()
- client/src/components/TeacherAttendanceCard.jsx

## Guardrails
1. Duplicate: Same Date dobara -> Error "Aaj ki Teacher Attendance ho chuki hai"
2. Future Date -> Error "Future date par Attendance nahi mark kar sakte"
3. Ek Teacher ki ek din me ek hi Attendance
4. public/ me file mat banao, Colors 11-design V2 ke hi use karo
5. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Teachers, Present, Absent, Late
- P Green, A Red, Late Orange, Button 44px

## Eval - Must Pass Before Commit
Run 09-evals/epic04/golden-tests-STORY-403.md and report Pass/Fail for each of 7 tests.

## Commit + PR
- Commit: [STORY-403] Teacher Attendance Mark
- Push: git push -u origin feature/STORY-403-teacher-attendance
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
