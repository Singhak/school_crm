# TASK-501 - Exam Setup

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-501-exam-setup.md
2. 05-skills/skill-exam/SKILL.md
3. 09-evals/epic05/golden-tests-STORY-501.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/ - REUSE patterns from FeeStructure, do not recreate

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-501-exam-setup
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Exam List Page - client/src/pages/ExamList.jsx
- Create Exam Form: Exam Naam, Class, Academic Year, Exam Date, Subjects List - Subject Naam + Total Marks, Add Subject Button
- List: Filter Class, Year, Search Naam, Har Card me Exam Naam, Class, Date, Status Draft / Published
- Edit: Draft me hi Edit, Published me Edit blocked

### 2. API - server/features/exams/
- POST /api/exams
- GET /api/exams?class=&year=
- GET /api/exams/:id
- PUT /api/exams/:id

### 3. Model
- Exam - name, className, academicYear, examDate, subjects [{subject, totalMarks}], status
- Migration: server/migrations/016-create-exam.js
- Do NOT modify Student / Fee / Attendance / Teacher models

### 4. Service + Component
- client/src/services/examService.js - Add createExam(), getExams(), getExam(), updateExam()
- client/src/components/ExamCard.jsx

## Guardrails
1. Duplicate Exam -> Error "Ye Exam pehle se hai"
2. Total Marks 0 ya Negative -> Error "Total Marks 0 se zyada hona chahiye"
3. Published Exam Edit -> Error "Published Exam Edit nahi kar sakte"
4. public/ me file mat banao, Colors 11-design V2 ke hi use karo - Primary Blue #1E40AF, Sidebar 260px, Topbar 64px, Card Radius 16px
5. Hardcoded data mat dalo, Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Exams, Draft, Published, Total Subjects
- Each Card me Icon, Button 44px, Input 44px

## Eval - Must Pass Before Commit
Run 09-evals/epic05/golden-tests-STORY-501.md and report Pass/Fail for each of 7 tests.

## Commit + PR
- Commit: [STORY-501] Exam Setup
- Push: git push -u origin feature/STORY-501-exam-setup
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
