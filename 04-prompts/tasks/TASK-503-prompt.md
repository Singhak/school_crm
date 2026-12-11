# TASK-503 - Result Calculation + Report Card

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-503-result-report-card.md
2. 05-skills/skill-exam/SKILL.md
3. 09-evals/epic05/golden-tests-STORY-503.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/features/exams/exam-model.js, marks-model.js - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-503-result-report-card
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Result Page - client/src/pages/ResultList.jsx
- Select Exam + Class, Student List with Total, %, Grade, Pass / Fail, Rank
- Fail Row Red me highlight

### 2. Report Card Page - client/src/pages/ReportCard.jsx
- Click Student -> Report Card: Naam, Class, Exam, Subject Table - Subject, Total, Obtained, Grade per Subject, Total, %, Overall Grade, Result, Signature area, Print Button

### 3. Calculation - Backend me karo, Frontend me hardcode mat karo
- Total = Sum Obtained, % = TotalObtained / TotalMarks * 100
- Grade: >=90 A+, >=80 A, >=70 B+, >=60 B, >=50 C, >=40 D, <40 Fail
- Pass = Har Subject me >=40%, ek me bhi fail toh Result Fail
- Rank: Class me % ke hisab se, Same % par same Rank

### 4. API - server/features/exams/
- GET /api/exams/:id/result?studentId=
- GET /api/exams/:id/report-card/:studentId
- GET /api/exams/:id/result/class-wise

### 5. Service + Component
- client/src/services/examService.js - Add getResult(), getReportCard()
- client/src/components/ReportCardView.jsx

## Guardrails
1. Total / Grade / Rank manual entry mat karo, auto calculate karo
2. Grade rule fixed se banao, apne man se mat banao
3. public/ me file mat banao, Colors 11-design V2 ke hi use karo
4. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Students, Pass, Fail, Avg %
- Report Card Print layout sahi ho, Card Radius 16px

## Eval - Must Pass Before Commit
Run 09-evals/epic05/golden-tests-STORY-503.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-503] Result Calculation + Report Card
- Push: git push -u origin feature/STORY-503-result-report-card
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
