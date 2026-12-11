# TASK-702 - Onboarding Wizard - 4 Steps

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-702-onboarding-wizard.md
2. 05-skills/skill-auth-onboarding/SKILL.md
3. 09-evals/epic07/golden-tests-STORY-702.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V3 Premium - Standard English Only, No big red banner
5. Existing code - server/features/auth/school-model.js from 701 - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-702-onboarding-wizard
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Onboarding Page - client/src/pages/Onboarding.jsx
- Link: /onboarding?token=XYZ, Token 24h valid, OTP Verify ke baad hi Step 1 khule
- Step 1 School Details: School Name, City, Medium Hindi/English/Both, Total Students
- Step 2 Admin Account: Admin Name, Mobile, Password (bcrypt hash)
- Step 3 Classes: Class 1-12 tick, Section A/B auto create
- Step 4 Invite + Import: Teacher Mobile -> Invite Link, Student CSV Import / Manual, Skip allowed
- Save & Continue: Har Step save hoga, Refresh par wahi Step khulega, Progress 25/50/75/100%
- Finish: onboardingComplete = true -> Redirect /dashboard, Dobara /onboarding kholo toh Redirect /dashboard

### 2. API - server/features/auth/
- GET /api/onboarding?token=
- POST /api/onboarding/verify-otp
- POST /api/onboarding/step1, step2, step3, step4
- GET /api/onboarding/progress?token=

### 3. Model
- Uses School + User from 701, Update School.onboardingStep, onboardingComplete
- Do NOT create duplicate School, Do NOT modify existing models

### 4. Service + Component
- client/src/services/onboardingService.js - Add getOnboarding(), verifyOtp(), saveStep1-4(), getProgress()
- client/src/components/OnboardingStepper.jsx

## Guardrails
1. Bina OTP ke Step 1 mat kholo
2. Expired Token par Form mat dikhao, Error "This onboarding link has expired. Please contact support."
3. Adhura Onboarding par Dashboard mat kholo
4. Password plain text me mat rakho, bcrypt se hash karo
5. UI me Hinglish mat likho, sab Standard English
6. Bada red banner mat banao, Toast + Redirect use karo
7. public/ me file mat banao, Colors 11-design V3 ke hi use karo

## UI - 11-design V3 Premium
- Layout: Left Blue Panel (Welcome + Benefits) + Right Form, Stepper 1-4 upar
- Mobile: Left Panel hide, Stepper compact, 1 Column
- Continue Button Blue, Skip Button Step 4 me

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-STORY-702.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-702] Onboarding Wizard - 4 Steps
- Push: git push -u origin feature/STORY-702-onboarding-wizard
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
