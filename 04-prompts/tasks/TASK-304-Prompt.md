# TASK-304 - Leave Application + Approval

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-304-leave-management.md
2. 05-skills/skill-attendance/SKILL.md
3. 09-evals/epic03/golden-tests-STORY-304.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/attendance/attendance-model.js - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-304-leave-management
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Leave Page - client/src/pages/LeaveList.jsx
- Apply Leave Form: Student Select, From Date, To Date, Reason (Required), Apply Button
- Leave List: Student, From, To, Reason, Status - Pending / Approved / Rejected, Approve / Reject Buttons
- Pending Leave cannot be deleted, only Approve / Reject

### 2. API - server/features/attendance/
- POST /api/attendance/leave
- GET /api/attendance/leave?studentId=&status=
- PUT /api/attendance/leave/:id/approve
- PUT /api/attendance/leave/:id/reject

### 3. Model
- New: Leave - studentId, fromDate, toDate, reason, status, appliedBy, approvedBy
- Migration: server/migrations/009-create-leave.js
- Do NOT delete Attendance rows - Approved Leave Attendance me Leave dikhe

### 4. Service + Component
- client/src/services/attendanceService.js - Add applyLeave(), getLeaves(), approveLeave(), rejectLeave()
- client/src/components/LeaveCard.jsx

## Guardrails
1. Reason empty -> Error "Reason required for leave"
2. From > To -> Error "From Date To Date se bada nahi ho sakta"
3. Overlapping Leave -> Error "Is date par Leave pehle se hai"
4. Reject bina Reason ke mat karo
5. Attendance row Delete mat karo
6. public/ me file mat banao, Colors 11-design V2 ke hi use karo
7. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Leaves, Pending, Approved, Rejected
- Approve Button Green, Reject Button Red Outline, Card Radius 16px

## Eval - Must Pass Before Commit
Run 09-evals/epic03/golden-tests-STORY-304.md and report Pass/Fail for each of 8 tests. If ANY fails, fix and re-test.

## Commit + PR
- Commit: [STORY-304] Leave Application + Approval
- Push: git push -u origin feature/STORY-304-leave-management
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
