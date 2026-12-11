# TASK-710 to 713 - Audit Fix Pack - P0 + P1

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.
Audit findings P0 block release, P1 block demo. P0 pehle, P1 uske baad.

## Read These Files FIRST
1. 02-product/audit/AUDIT-FIX-PACK-P0-P1.md
2. 02-product/stories/STORY-710-admissions-capture-fix.md
3. 02-product/stories/STORY-711-parent-dashboard-fix.md
4. 02-product/stories/STORY-712-demo-seed-fix.md
5. 02-product/stories/STORY-713-role-menu-cleanup.md
6. 09-evals/epic07/golden-tests-AUDIT-710-713.md - You must pass ALL these tests
7. 11-design/ui-guidelines.md - V3 Premium - Standard English Only

## Order - Ek Task Ek Baar, Ek PR Ek Baar
- TASK-710 -> Branch feature/STORY-710-admissions-capture-fix -> Eval -> PR to develop -> Merge -> Phir 711
- TASK-711 -> Branch feature/STORY-711-parent-dashboard-fix -> Eval -> PR to develop -> Merge -> Phir 712
- TASK-712 -> Branch feature/STORY-712-demo-seed-fix -> Eval -> PR to develop -> Merge -> Phir 713
- TASK-713 -> Branch feature/STORY-713-role-menu-cleanup -> Eval -> PR to develop -> Merge

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-XXX-...
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task 710 - Admissions Capture Fix
- File: client/src/pages/EnquiryList.jsx - New Enquiry button onClick fix karo, navigate('/enquiries/new') hona chahiye
- File: client/src/pages/EnquiryForm.jsx - Form exist karta hai ya nahi check karo
- File: client/src/App.jsx - Route /enquiries/new -> EnquiryForm
- List me upar Right me + New Enquiry hamesha dikhao

## Task 711 - Parent Dashboard Fix
- File: client/src/pages/ParentDashboard.jsx - School Totals, Recent Admissions, All Payments hatao, Sirf Child data dikhao
- Backend: server/features/parent/ - 403 check lagao, student.parentId === req.user.id nahi hai toh 403
- Backend: /api/dashboard/school, /api/fees/all ko Parent role se block karo
- Menu: Parent ko sirf Parent wale items dikhao

## Task 712 - Demo Seed Fix
- File: server/seed/demoSeed.js - Purana seed delete karke naya banao, AUDIT-FIX-PACK me di gayi kahani ke hisab se
- Receipt me Name + Class + Parent + Mode + Receipt No - Generic "Student" mat likho
- Seed idempotent ho, Duplicate na bane

## Task 713 - Role Menu Cleanup
- File: client/src/components/Sidebar.jsx - Menu Role se filter karo
- File: client/src/pages/TeacherDashboard.jsx, AccountantDashboard.jsx - Top 4 Cards hi rakho
- File: client/src/components/MobileNav.jsx - Bottom Nav 4 items

## Guardrails
1. OTP / Firebase ka code mat chhedo, 709 alag hai
2. Firestore me School Data mat rakho, MongoDB hi rahega
3. UI me Hinglish mat likho, sab Standard English
4. Bada red banner mat banao, Toast + Redirect use karo
5. public/ me file mat banao, Colors 11-design V3 ke hi use karo
6. Parent ka data Backend se bhi block karo, sirf Frontend chhupana kaafi nahi hai

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-AUDIT-710-713.md and report Pass/Fail for each test.

## Commit + PR
- Commit: [STORY-710] Fix: Admissions Capture - Add Enquiry opens Form, etc. Har Story ka alag commit
- Push: git push -u origin feature/STORY-XXX-...
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
