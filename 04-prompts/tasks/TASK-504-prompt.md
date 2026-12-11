# TASK-504 - Result Publish + Parent Notification

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-504-result-publish.md
2. 05-skills/skill-exam/SKILL.md
3. 05-skills/skill-notification/SKILL.md - WhatsApp rules, duplicate protection
4. 09-evals/epic05/golden-tests-STORY-504.md - You must pass ALL these tests
5. 11-design/ui-guidelines.md - V2 Premium
6. Existing code - server/features/exams/exam-model.js, marks-model.js - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-504-result-publish
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Publish - Result Page par Publish Button
- Click Publish -> Confirm -> Exam Status Draft -> Published, Button Disable + "Published"
- Duplicate Publish -> Error "Result pehle se Published hai"
- Publish ke baad Marks Entry blocked

### 2. Notification List Page - client/src/pages/ResultNotify.jsx
- Published Exam ke sab Students, Har Row me Naam, Class, Mobile, Last Notification Date, Notify Button, Bulk Notify Button upar - Max 50

### 3. Single + Bulk Notify
- Notify -> WhatsApp Alert sent (MVP: Log + DB Save, no real WhatsApp API), Button Disable + "Notify kar diya"
- Duplicate same Exam same Student -> Error "Is Exam ka Notification pehle hi bheja gaya hai"
- Message Template: Namaste, {Parent Naam} ji, {Student Naam} ka {Exam Naam} ka Result aa gaya hai. Total: {Total}/{TotalMarks}, %: {Percentage}%, Grade: {Grade}, Result: {Pass/Fail} - {School Naam}

### 4. API - server/features/exams/
- POST /api/exams/:id/publish
- POST /api/exams/:id/notify/:studentId
- POST /api/exams/:id/notify/bulk
- GET /api/exams/:id/notify/history?studentId=

### 5. Model
- ResultNotification - examId, studentId, message, channel=WhatsApp, status, sentAt, sentBy
- Do NOT modify Exam / Marks / Student models

### 6. Service + Component
- client/src/services/examService.js + notificationService.js - Add publishResult(), sendResultNotify(), sendBulkResultNotify()
- client/src/components/ResultNotifyCard.jsx

## Guardrails
1. Duplicate Publish / Notification mat bhejo
2. Real WhatsApp API mat jodo, Log + DB Save karo
3. Bulk me 50 se zyada mat bhejo
4. public/ me file mat banao, Colors 11-design V2 ke hi use karo
5. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Students, Published, Notified, Pending Notify
- Publish Button Green, Notify Button Blue, Card Radius 16px

## Eval - Must Pass Before Commit
Run 09-evals/epic05/golden-tests-STORY-504.md and report Pass/Fail for each of 7 tests.

## Commit + PR
- Commit: [STORY-504] Result Publish + Parent Notification
- Push: git push -u origin feature/STORY-504-result-publish
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
