# TASK-604 - Homework Submit + Teacher Check

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-604-homework-submit.md
2. 05-skills/skill-dashboard/SKILL.md
3. 09-evals/epic06/golden-tests-STORY-604.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/dashboard/homework-model.js from 603 - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-604-homework-submit
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Homework Detail + Submit - client/src/pages/HomeworkDetail.jsx
- Submit Form: Homework auto, Student Select, Submit Text, Submit Link Optional, Submit Button
- Submission List: Student Naam, Submit Date, Status Submitted / Checked, Remark

### 2. Teacher Check
- Check Button -> Remark, Marks Optional, Status Submitted -> Checked

### 3. API - server/features/dashboard/
- POST /api/homework/:id/submit
- GET /api/homework/:id/submissions?studentId=
- PUT /api/homework/submission/:id/check

### 4. Model
- HomeworkSubmission - homeworkId, studentId, submitText, submitLink, submittedAt, status, remark, marks
- Migration: server/migrations/021-create-homework-submission.js
- Do NOT modify Homework / Student models

### 5. Service + Component
- client/src/services/dashboardService.js - Add submitHomework(), getSubmissions(), checkSubmission()
- client/src/components/HomeworkSubmissionCard.jsx

## Guardrails
1. Duplicate Submit -> Error "Homework pehle se Submit ho chuka hai"
2. Submit ke baad Edit -> Error "Submit ke baad Edit nahi kar sakte"
3. Checked ke baad Submit -> Error "Checked Homework par Submit nahi kar sakte"
4. public/ me file mat banao, Colors 11-design V2 ke hi use karo
5. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Submissions, Submitted, Checked, Pending
- Check Button Green, Card Radius 16px

## Eval - Must Pass Before Commit
Run 09-evals/epic06/golden-tests-STORY-604.md and report Pass/Fail for each of 7 tests.

## Commit + PR
- Commit: [STORY-604] Homework Submit + Teacher Check
- Push: git push -u origin feature/STORY-604-homework-submit
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
