# TASK-714 to 717 - Audit Fix Pack 2

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.
Audit Round 2 findings. P0 pehle, P1 uske baad. 710-713 DONE hone chahiye tabhi 714 shuru karo.

## Read These Files FIRST
1. 02-product/audit/AUDIT-FIX-PACK-2-714-717.md
2. 02-product/stories/STORY-714-role-demos-data-linked.md
3. 02-product/stories/STORY-715-followup-counts.md
4. 02-product/stories/STORY-716-fee-initial-state.md
5. 02-product/stories/STORY-717-mobile-scrolling.md
6. 09-evals/epic07/golden-tests-AUDIT-714-717.md - You must pass ALL these tests
7. 11-design/ui-guidelines.md - V3 Premium - Standard English Only

## Order - Ek Task Ek Baar, Ek PR Ek Baar
- TASK-714 -> Branch feature/STORY-714-role-demos-data-linked -> Eval -> PR to develop -> Merge -> Phir 715
- TASK-715 -> Branch feature/STORY-715-followup-counts -> Eval -> PR to develop -> Merge -> Phir 716
- TASK-716 -> Branch feature/STORY-716-fee-initial-state -> Eval -> PR to develop -> Merge -> Phir 717
- TASK-717 -> Branch feature/STORY-717-mobile-scrolling -> Eval -> PR to develop -> Merge

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-XXX-...
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task 714 - Role Demos Data-Linked
- File: server/seed/demoSeed.js - 6 Demo Users banao (712 ke Seed me add karo)
- File: client/src/pages/Login.jsx - Demo Login Buttons, Har Button POST /api/auth/demo-login { role }
- File: server/features/auth/ - POST /api/auth/demo-login, Demo ke liye hi hai, Prod me disable karo
- File: client/src/components/Header.jsx - Hardcoded "Demo Admin" hatao, Session User ka naam dikhao
- File: TeacherDashboard, ParentDashboard - Data Seed se aana chahiye, Hardcoded khaali mat rakho

## Task 715 - Follow-up Counts
- File: server/utils/enquiryCounts.js (NEW) - Ek hi function, Dashboard + List dono isi ko use karenge
- Definition: Pending = status IN [New, Follow-up] AND followUpDate <= today AND NOT IN [Admitted, Cancelled]
- Dashboard ka apna alag count mat karo, API se lo

## Task 716 - Fee Initial State
- File: client/src/pages/FeeCollection.jsx - Initial fees = null rakho, 0 mat rakho, Placeholder "Select a student to view fees" + `--` dikhao
- Rs 0 sirf tab dikhao jab sach me Fees 0 hai

## Task 717 - Mobile Scrolling
- File: client/src/pages/ReceptionistDashboard.jsx - KPI 2-col compact + Follow-ups pehle dikhao
- File: client/src/components/Sidebar.jsx - Principal Nav Grouped + Collapsible
- File: client/src/components/MobileNav.jsx - Bottom Nav 4 items

## Guardrails
1. Demo Login ko Prod me disable karo, ENV ENABLE_DEMO_LOGIN=false par Buttons mat dikhao
2. Parent ka data Backend se bhi block karo, sirf Frontend chhupana kaafi nahi hai
3. UI me Hinglish mat likho, sab Standard English
4. Bada red banner mat banao, Toast + Redirect use karo
5. public/ me file mat banao, Colors 11-design V3 ke hi use karo
6. Rs 0 ko Default mat dikhao jab Data load hi nahi hua hai

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-AUDIT-714-717.md and report Pass/Fail for each test.

## Commit + PR
- Commit: [STORY-714] Fix: Role Demos Data-Linked, etc. Har Story ka alag commit
- Push: git push -u origin feature/STORY-XXX-...
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
