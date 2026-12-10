# TASK-402 - Class-Subject Assign + Timetable

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-402-assign-timetable.md
2. 05-skills/skill-teacher/SKILL.md
3. 09-evals/epic04/golden-tests-STORY-402.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/teachers/teacher-model.js from 401 - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-402-assign-timetable
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Assign Page - client/src/pages/TeacherAssign.jsx
- Assign Form: Teacher Select, Class Select, Subject Select, Day Mon-Sat, Period 1-8, Start Time, End Time
- Assign List: Teacher-wise, Class-wise

### 2. Timetable Page - client/src/pages/Timetable.jsx
- Filter by Class, Filter by Day
- Table: Period, Subject, Teacher

### 3. API - server/features/teachers/
- POST /api/teachers/assign
- GET /api/teachers/assign?teacherId=&class=
- GET /api/teachers/timetable?class=&day=
- DELETE /api/teachers/assign/:id - Only Assign delete allowed

### 4. Model
- TeacherAssign - teacherId, className, subject, day, period, startTime, endTime
- Migration: server/migrations/012-create-teacher-assign.js
- Do NOT modify Teacher / Student models

### 5. Service + Component
- client/src/services/teacherService.js - Add assignTeacher(), getTimetable(), deleteAssign()
- client/src/components/TimetableCard.jsx

## Guardrails
1. Overlapping Teacher -> Error "Is Time par Teacher pehle se assign hai"
2. Overlapping Class Period -> Error "Is Class ke is Period me Teacher pehle se hai"
3. Inactive Teacher -> Error "Inactive Teacher ko Assign nahi kar sakte"
4. Teacher Delete NOT allowed, Assign Delete allowed
5. public/ me file mat banao, Colors 11-design V2 ke hi use karo
6. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Assign, Total Teachers, Total Classes, Total Subjects
- Timetable Table Header bg-slate-50, Card Radius 16px

## Eval - Must Pass Before Commit
Run 09-evals/epic04/golden-tests-STORY-402.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-402] Class-Subject Assign + Timetable
- Push: git push -u origin feature/STORY-402-assign-timetable
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
