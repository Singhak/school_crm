# TASK-401 - Teacher Registration + Profile

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-401-teacher-profile.md
2. 05-skills/skill-teacher/SKILL.md
3. 09-evals/epic04/golden-tests-STORY-401.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/ - REUSE patterns from Student module, do not recreate

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-401-teacher-profile
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Teacher List + Profile - client/src/pages/TeacherList.jsx, TeacherProfile.jsx
- Add Teacher Form: Naam, Mobile 10 digit, Subjects Multi-select, Qualification, Joining Date, Salary Optional
- List: Search Naam / Mobile, Filter Subject, Status Active / Inactive
- Profile View: Naam, Mobile, Subjects, Qualification, Joining Date, Status
- Edit: Naam / Subjects / Qualification change ho sakte hain, Mobile Disabled
- Inactive Button - Delete Button NOT allowed

### 2. API - server/features/teachers/
- POST /api/teachers
- GET /api/teachers?search=&subject=
- GET /api/teachers/:id
- PUT /api/teachers/:id

### 3. Model
- Teacher - name, mobile, subjects, qualification, joiningDate, status, salary
- Migration: server/migrations/011-create-teacher.js
- Do NOT modify Student / Fee / Attendance models

### 4. Service + Component
- client/src/services/teacherService.js - Add createTeacher(), getTeachers(), getTeacher(), updateTeacher()
- client/src/components/TeacherCard.jsx

## Guardrails
1. Duplicate Mobile -> Error "Is Mobile par Teacher pehle se hai"
2. Mobile 10 digit nahi -> Error "Mobile 10 digit ka hona chahiye"
3. Teacher Delete NOT allowed - only Inactive
4. public/ me file mat banao, Colors 11-design V2 ke hi use karo - Primary Blue #1E40AF, Sidebar 260px, Topbar 64px, Card Radius 16px
5. Hardcoded data mat dalo, Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Teachers, Active, Inactive, Subjects Count
- Each Card me Icon, Button 44px, Input 44px

## Eval - Must Pass Before Commit
Run 09-evals/epic04/golden-tests-STORY-401.md and report Pass/Fail for each of 8 tests. If ANY fails, fix and re-test.

## Commit + PR
- Commit: [STORY-401] Teacher Registration + Profile
- Push: git push -u origin feature/STORY-401-teacher-profile
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
