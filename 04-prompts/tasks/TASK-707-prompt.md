# TASK-707 - Accountant + Receptionist Roles

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.
701-705 DONE Hai, 706 DONE hona chahiye tabhi 707 shuru karo.

## Read These Files FIRST - Do Not Skip
1. 02-product/roles/ROLE-MATRIX-V2-7-ROLES.md
2. 02-product/stories/STORY-707-accountant-receptionist.md
3. 09-evals/epic07/golden-tests-STORY-707.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V3 Premium - Standard English Only, No big red banner
5. Existing code - server/features/fees/ + server/features/admission/ - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-707-accountant-receptionist
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Accountant Dashboard - client/src/pages/AccountantDashboard.jsx
- Collected Today, Pending Today, Due This Month, Receipts Today, Due List Table, Collect Fees Button, Print Receipt Button, Send Reminder Button

### 2. Receptionist Dashboard - client/src/pages/ReceptionistDashboard.jsx
- New Enquiries Today, Follow-up Pending, Admissions Today, Calls Pending, Enquiry List, Add Enquiry Button, Follow-up Call Button

### 3. API - server/features/auth/
- GET /api/accountant/summary
- GET /api/receptionist/summary
- POST /api/fees/collect - Accountant only, Teacher / Receptionist -> 403
- POST /api/enquiries - Receptionist only

### 4. Model
- Uses User from 701-705, Add role values Accountant / Receptionist, No new model
- Uses Fee + Enquiry models from Epic 01 / 02, Do NOT modify them

### 5. Guardrails
1. Accountant ne Marks Entry ki toh 403
2. Receptionist ne Fees Collect ki toh 403
3. UI me Hinglish mat likho, sab Standard English
4. Bada red banner mat banao, Toast + Redirect use karo
5. public/ me file mat banao, Colors 11-design V3 ke hi use karo

## UI - 11-design V3 Premium
- Layout: Sidebar 260px / 72px + Topbar 64px, Stats Cards upar, Table neeche

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-STORY-707.md and report Pass/Fail for each of 7 tests.

## Commit + PR
- Commit: [STORY-707] Accountant + Receptionist Roles
- Push: git push -u origin feature/STORY-707-accountant-receptionist
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
