# TASK-701 - Landing + Book Demo + Super Admin Create School

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-701-landing-superadmin.md
2. 05-skills/skill-auth-onboarding/SKILL.md
3. 09-evals/epic07/golden-tests-STORY-701.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V3 Premium - Standard English Only, No big red banner
5. Existing code - server/ - REUSE patterns

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-701-landing-superadmin
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Landing Page - client/src/pages/Landing.jsx (Public, No Login)
- Hero, Features, Pricing, Demo Video, Testimonials, Book Free Demo Button
- Book Demo Form: School Name, Principal Name, Mobile 10-digit, City, Students Count -> Save as Lead, Status New

### 2. Super Admin Panel - client/src/pages/SuperAdminLeads.jsx (Super Admin only)
- Lead List: Filter Status New / Contacted / Approved / Rejected
- Create School Button: Lead -> Approve -> School Create: School Name + Principal Mobile -> Onboarding Token Link (24h valid) -> WhatsApp Log + DB Save

### 3. Public Sign Up Blocked
- /signup kholne par Error "Sign up is not available. Please book a demo." + Redirect / par

### 4. API - server/features/auth/
- POST /api/leads
- GET /api/admin/leads
- POST /api/admin/schools
- GET /api/admin/schools

### 5. Model
- Lead - schoolName, principalName, mobile, city, studentCount, status
- School - name, city, medium, totalStudents, onboardingToken, onboardingTokenExpiry, onboardingComplete=false, onboardingStep=1, createdBy
- Migration: server/migrations/022-create-lead-school.js
- Do NOT modify existing models

### 6. Service
- client/src/services/authService.js - Add createLead(), getLeads(), createSchool()
- client/src/constants/messages.js - Sab strings yahi se, Hinglish nahi

## Guardrails
1. Public Sign Up kabhi mat kholo, sirf Super Admin School bana sakta hai
2. Duplicate Mobile se School mat banao
3. UI me Hinglish mat likho, sab Standard English
4. Bada red banner mat banao, Toast + Redirect use karo
5. public/ me file mat banao, Colors 11-design V3 ke hi use karo
6. Failed to fetch bada banner banke nahi aana chahiye

## UI - 11-design V3 Premium
- Landing: Hero + Features + Pricing + Demo + Testimonials, 1 Column Mobile
- Super Admin: Stats Cards + Table + Filter Pills
- Layout: Landing alag, App alag

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-STORY-701.md and report Pass/Fail for each of 7 tests.

## Commit + PR
- Commit: [STORY-701] Landing + Book Demo + Super Admin Create School
- Push: git push -u origin feature/STORY-701-landing-superadmin
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
