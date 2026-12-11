# TASK-708 - Multi-Role - 1 Aadmi, 2 Roles, 1 Login

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.
701-705 DONE Hai, 706 + 707 DONE hone chahiye tabhi 708 shuru karo.

## Read These Files FIRST - Do Not Skip
1. 02-product/roles/ROLE-MATRIX-V2-7-ROLES.md
2. 02-product/stories/STORY-708-multi-role.md
3. 09-evals/epic07/golden-tests-STORY-708.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V3 Premium - Standard English Only, No big red banner
5. Existing code - server/features/auth/user-model.js, client/src/components/Sidebar.jsx - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-708-multi-role
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Extra Roles - User Detail me
- Owner / Principal User Detail khole -> Extra Roles Select kare -> Accountant / Receptionist / Teacher me se 1-2 chun sake -> Save
- Teacher khud apna Extra Role nahi le sakta -> 403, Sirf Owner / Principal de sakta hai

### 2. Sidebar - extraRoles ke hisab se Menu dikhega
- Principal + Accountant wale ko Principal Dashboard + Fees Collect dono dikhe
- Teacher + Receptionist wale ko Homework + Enquiry dono dikhe
- Extra Role hatane par us Role ka Page gayab ho jaye, Data delete mat karo

### 3. API - server/features/auth/
- POST /api/users/:id/extra-roles - Owner / Principal only
- DELETE /api/users/:id/extra-roles/:role - Owner / Principal only
- GET /api/auth/me - role + extraRoles dono aaye

### 4. Model
- Uses User from 701-705, Add field extraRoles: [String] - Default [], Values: Accountant / Receptionist / Teacher / Principal / Owner
- Do NOT create new User model, Do NOT delete User data
- Migration: server/migrations/026-add-extraRoles.js

### 5. Guardrails
1. 1 Login me hi 2 Roles ka access mile, 2 Login mat banao
2. Primary Role kabhi nahi badlega Extra Role se
3. UI me Hinglish mat likho, sab Standard English
4. Bada red banner mat banao, Toast + Redirect use karo
5. public/ me file mat banao, Colors 11-design V3 ke hi use karo

## UI - 11-design V3 Premium
- Layout: User Detail me Extra Roles Section, Sidebar me dono Roles ke Menu

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-STORY-708.md and report Pass/Fail for each of 6 tests.

## Commit + PR
- Commit: [STORY-708] Multi-Role - 1 Aadmi, 2 Roles, 1 Login
- Push: git push -u origin feature/STORY-708-multi-role
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
