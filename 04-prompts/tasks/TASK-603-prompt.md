# TASK-603 - Homework Assign + View

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-603-homework-assign.md
2. 05-skills/skill-dashboard/SKILL.md
3. 09-evals/epic06/golden-tests-STORY-603.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/dashboard/notice-model.js - REUSE pattern

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-603-homework-assign
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Homework Page - client/src/pages/HomeworkList.jsx
- Assign Form: Class, Subject, Title, Description, Due Date Future only, Attachment Link Optional (sirf Link)
- List: Filter Class, Subject, Status, Search Title
- Card: Title, Subject, Class, Due Date, Assigned By, Status - Pending / Overdue (Due beet gaya toh Overdue Red me)
- Detail: Full Description, Attachment Link clickable

### 2. API - server/features/dashboard/
- POST /api/homework
- GET /api/homework?class=&subject=&status=
- GET /api/homework/:id

### 3. Model
- Homework - className, subject, title, description, dueDate, attachmentLink, assignedBy, status
- Migration: server/migrations/020-create-homework.js
- Do NOT modify existing models

### 4. Service + Component
- client/src/services/dashboardService.js - Add createHomework(), getHomework(), getHomeworkById()
- client/src/components/HomeworkCard.jsx

## Guardrails
1. Due Date Past -> Error "Due Date aaj se aage honi chahiye"
2. Title / Description empty -> Error "Title / Description required hai"
3. Homework Delete NOT allowed - only Inactive
4. File Upload mat jodo, sirf Link rakho
5. public/ me file mat banao, Colors 11-design V2 ke hi use karo
6. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Homework, Active, Overdue, Inactive
- Homework Card Radius 16px, Overdue Red Badge

## Eval - Must Pass Before Commit
Run 09-evals/epic06/golden-tests-STORY-603.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-603] Homework Assign + View
- Push: git push -u origin feature/STORY-603-homework-assign
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
