# TASK-404 - Teacher Leave + Approval

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-404-teacher-leave.md
2. 05-skills/skill-teacher/SKILL.md
3. 09-evals/epic04/golden-tests-STORY-404.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/teachers/teacher-model.js - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-404-teacher-leave
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Leave Page - client/src/pages/TeacherLeave.jsx
- Apply Leave Form: Teacher Select, From Date, To Date, Reason Required, Apply Button
- Leave List: Teacher, From, To, Reason, Status - Pending / Approved / Rejected, Approve / Reject Buttons

### 2. API - server/features/teachers/
- POST /api/teachers/leave
- GET /api/teachers/leave?teacherId=&status=
- PUT /api/teachers/leave/:id/approve
- PUT /api/teachers/leave/:id/reject

### 3. Model
- TeacherLeave - teacherId, fromDate, toDate, reason, status, appliedBy, approvedBy
- Migration: server/migrations/014-create-teacher-leave.js
- Do NOT delete Attendance rows - Approved Leave Attendance me Leave dikhe

### 4. Service + Component
- client/src/services/teacherService.js - Add applyTeacherLeave(), getTeacherLeaves(), approveTeacherLeave(), rejectTeacherLeave()
- client/src/components/TeacherLeaveCard.jsx

## Guardrails
1. Reason empty -> Error "Reason required for leave"
2. From > To -> Error "From Date To Date se bada nahi ho sakta"
3. Overlapping Leave -> Error "Is date par Leave pehle se hai"
4. Reject bina Reason ke mat karo
5. Attendance Delete mat karo
6. public/ me file mat banao, Colors 11-design V2 ke hi use karo
7. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Leaves, Pending, Approved, Rejected
- Approve Green, Reject Red Outline, Card Radius 16px

## Eval - Must Pass Before Commit
Run 09-evals/epic04/golden-tests-STORY-404.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-404] Teacher Leave + Approval
- Push: git push -u origin feature/STORY-404-teacher-leave
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
