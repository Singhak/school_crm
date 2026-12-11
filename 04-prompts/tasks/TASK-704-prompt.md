# TASK-704 - Google Login + Session + Role Guard

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-704-google-login-guard.md
2. 05-skills/skill-auth-onboarding/SKILL.md
3. 09-evals/epic07/golden-tests-STORY-704.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V3 Premium - Standard English Only, No big red banner
5. Existing code - server/features/auth/user-model.js, Login.jsx from 703 - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-704-google-login-guard
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Google Login - Login Page me Continue with Google Button enable karo
- Google Success: Pehli baar Google se login par ek baar Mobile Number maango -> Save karo
- Session: JWT 7 days, Refresh token, GET /api/auth/me se User + Role + School aaye

### 2. Guards - client/src/components/ProtectedRoute.jsx
- onboardingComplete == false -> /onboarding par redirect, Dashboard mat kholo
- Role Guard: SuperAdmin -> /admin, SchoolAdmin -> /dashboard, Teacher -> /teacher-dashboard, Parent -> /parent-dashboard (Phase 2 me, abhi /dashboard par Role-wise sections hide karo)
- 401: API se 401 aaye toh bada banner MAT dikhao, /login par redirect + Toast "Your session has expired. Please log in again."

### 3. Logout
- Token clear, Redirect /login, Back button se Dashboard mat khule

### 4. API - server/features/auth/
- POST /api/auth/google
- GET /api/auth/me
- GET /api/auth/session

### 5. Model
- Uses User from 701-703, Add googleId field, No new model

### 6. Service
- client/src/services/authService.js - Add googleLogin(), getMe(), getSession()

## Guardrails
1. Login + Server error ko mix mat karo, bada red banner mat banao
2. UI me Hinglish mat likho, sab Standard English
3. public/ me file mat banao, Colors 11-design V3 ke hi use karo
4. Token ko localStorage ke alawa kahin log mat karo

## UI - 11-design V3 Premium
- Layout: Login Page - Mobile OTP Primary, OR divider, Google Secondary
- Guard: Loading skeleton dikhao, blank page mat dikhao

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-STORY-704.md and report Pass/Fail for each of 7 tests.

## Commit + PR
- Commit: [STORY-704] Google Login + Session + Role Guard
- Push: git push -u origin feature/STORY-704-google-login-guard
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
