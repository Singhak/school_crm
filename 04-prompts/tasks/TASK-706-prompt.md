# TASK-706 - Owner + Principal Split

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.
701-705 DONE Hai - Isko dobara mat kholo, Sirf Add-on banao.

## Read These Files FIRST - Do Not Skip
1. 02-product/roles/ROLE-MATRIX-V2-7-ROLES.md
2. 02-product/stories/STORY-706-owner-principal-split.md
3. 09-evals/epic07/golden-tests-STORY-706.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V3 Premium - Standard English Only, No big red banner
5. Existing code - server/features/auth/user-model.js from 701-705 - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-706-owner-principal-split
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Owner Dashboard - client/src/pages/OwnerDashboard.jsx
- Total Fees Collected Today, Pending Fees, Total Students, Total Teachers, Present Today, Daily Collection Table, Approve Discount / Refund Button

### 2. Principal Dashboard - client/src/pages/PrincipalDashboard.jsx
- Present Today, Absent Today, Teachers Present, Pending Leaves, Upcoming Exams, Pending Homework, Approve Leave / Notice / Exam Button

### 3. School Admin Role Khatam
- Naya User banate waqt School Admin Option mat dikhao, Sirf Owner / Principal / Teacher / Accountant / Receptionist / Parent dikhao
- Old School Admin Users Migrate: Old School Admin login kare toh ek baar Owner ya Principal chunna pade, Data delete mat karo

### 4. API - server/features/auth/
- GET /api/owner/summary
- GET /api/principal/summary
- POST /api/admin/migrate-role - Owner only
- GET /api/auth/me - role Owner / Principal aaye

### 5. Model
- Uses User from 701-705, Add role values Owner / Principal, Remove SchoolAdmin from dropdown
- Migration: server/migrations/025-split-schooladmin-owner-principal.js

### 6. Guardrails
1. Owner ne Attendance Mark ki toh 403
2. Principal ne Fees Collect ki toh 403
3. UI me Hinglish mat likho, sab Standard English
4. Bada red banner mat banao, Toast + Redirect use karo
5. public/ me file mat banao, Colors 11-design V3 ke hi use karo
6. 701-705 ka code mat todo, Teacher ka Assigned Class Rule same rahega

## UI - 11-design V3 Premium
- Layout: Sidebar 260px / 72px + Topbar 64px, Stats Cards upar, Table neeche

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-STORY-706.md and report Pass/Fail for each of 7 tests.

## Commit + PR
- Commit: [STORY-706] Owner + Principal Split
- Push: git push -u origin feature/STORY-706-owner-principal-split
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
