# TASK-703 - Mobile OTP Login - WhatsApp OTP

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-703-otp-login.md
2. 05-skills/skill-auth-onboarding/SKILL.md
3. 09-evals/epic07/golden-tests-STORY-703.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V3 Premium - Standard English Only, No big red banner
5. Existing code - server/features/auth/user-model.js from 701-702 - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-703-otp-login
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Login Page - client/src/pages/Login.jsx (Mobile OTP Primary)
- Mobile Number Input 10-digit + Send OTP Button (Primary, bada)
- OTP Input + Verify Button
- Google Button Secondary neeche, OR divider ke saath (Google ka kaam 704 me, abhi sirf Button dikhao, click par "Coming soon" mat dikhao, 704 tak disable rakho ya placeholder rakho)

### 2. OTP Logic
- OTP 6-digit, 5 min expiry, WhatsApp se bhejo (MVP: Log + DB Save, Real WABA Phase 2 me)
- 3 baar galat OTP -> 10 min block
- Verify Success -> Session JWT 7 days -> Role check -> onboardingComplete false -> /onboarding, true -> /dashboard

### 3. API - server/features/auth/
- POST /api/auth/send-otp
- POST /api/auth/verify-otp
- POST /api/auth/logout

### 4. Model
- Otp - mobile, otpHash, expiresAt, attempts, purpose, status
- Migration: server/migrations/023-create-otp.js
- Do NOT modify existing models

### 5. Service
- client/src/services/authService.js - Add sendOtp(), verifyOtp(), logout()
- client/src/constants/messages.js - Sab strings yahi se

## Guardrails
1. OTP plain text me DB me mat rakho, hash karke rakho
2. Invalid Mobile par OTP mat bhejo, Error "Please enter a valid 10-digit mobile number."
3. UI me Hinglish mat likho, sab Standard English
4. Bada red banner mat banao, Toast + Redirect use karo
5. public/ me file mat banao, Colors 11-design V3 ke hi use karo

## UI - 11-design V3 Premium
- Layout: Center Card, Mobile OTP Primary, Google Secondary, Standard English Only
- Mobile: 1 Column, Full width Button

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-STORY-703.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-703] Mobile OTP Login - WhatsApp OTP
- Push: git push -u origin feature/STORY-703-otp-login
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
