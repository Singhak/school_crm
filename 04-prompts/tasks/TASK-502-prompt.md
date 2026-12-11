# TASK-502 - Marks Entry

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-502-marks-entry.md
2. 05-skills/skill-exam/SKILL.md
3. 09-evals/epic05/golden-tests-STORY-502.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/exams/exam-model.js from 501 - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-502-marks-entry
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Marks Entry Page - client/src/pages/MarksEntry.jsx
- Select Exam + Class, Student List shows all students of that Class
- Each Student Row: Naam, Har Subject ke liye Marks Input - Placeholder Total Marks dikhe, Absent Checkbox
- Save Button -> Sab Marks saved in one go

### 2. API - server/features/exams/
- GET /api/exams/:id/marks?studentId=
- POST /api/exams/:id/marks

### 3. Model
- Marks - examId, studentId, subject, marksObtained, totalMarks, enteredBy, enteredAt
- Migration: server/migrations/017-create-marks.js
- Do NOT modify Exam / Student models

### 4. Service + Component
- client/src/services/examService.js - Add getMarks(), saveMarks()
- client/src/components/MarksRow.jsx

## Guardrails
1. Marks <0 ya > Total -> Error "Marks 0 se Total Marks ke beech me hone chahiye"
2. Duplicate Marks -> Error "Marks pehle se dale gaye hain"
3. Published Exam Entry -> Error "Published Exam me Marks nahi dal sakte"
4. public/ me file mat banao, Colors 11-design V2 ke hi use karo
5. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Students, Marks Entered, Pending, Absent
- Marks Input me Total dikhe, Card Radius 16px

## Eval - Must Pass Before Commit
Run 09-evals/epic05/golden-tests-STORY-502.md and report Pass/Fail for each of 7 tests.

## Commit + PR
- Commit: [STORY-502] Marks Entry
- Push: git push -u origin feature/STORY-502-marks-entry
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
