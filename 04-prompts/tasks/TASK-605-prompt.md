# TASK-605 - Notice / Homework Correction + Notification

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-605-correction-notification.md
2. 05-skills/skill-dashboard/SKILL.md
3. 05-skills/skill-notification/SKILL.md - WhatsApp rules, duplicate protection
4. 09-evals/epic06/golden-tests-STORY-605.md - You must pass ALL these tests
5. 11-design/ui-guidelines.md - V2 Premium
6. Existing code - server/features/dashboard/notice-model.js, homework-model.js - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-605-correction-notification
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Correction Form - Notice + Homework List me Correction Button
- Type Select - Notice / Homework, Original Select, New Title / Message / Description, Reason Required, Correction Button
- Reason empty -> Error "Reason required for correction"
- Correction creates NEW entry with type=correction, linkedId, reason
- Original NEVER deleted, NEVER edited - Ledger me dono dikhen

### 2. Notification - Notice / Homework par Notify Button
- Notify -> WhatsApp Alert sent (MVP: Log + DB Save, no real WhatsApp API), Button Disable + "Notify kar diya"
- Duplicate same Notice / Homework same Student -> Error "Notification pehle hi bheja gaya hai"
- Bulk Notify Max 50
- Message Templates: skill-dashboard me diye hain, wahi use karo

### 3. API - server/features/dashboard/
- POST /api/notices/correction
- POST /api/homework/correction
- POST /api/notices/:id/notify
- POST /api/homework/:id/notify
- GET /api/notices/correction/history?refId=

### 4. Model
- Notification - type, refId, studentId, message, channel=WhatsApp, status, sentAt, sentBy
- Do NOT modify existing models, do NOT delete Notice / Homework rows

### 5. Service + Component
- client/src/services/dashboardService.js + notificationService.js - Add correctNotice(), correctHomework(), notifyNotice(), notifyHomework()
- client/src/components/LedgerRow.jsx - Reuse if exists

## Guardrails
1. Notice / Homework Delete NOT allowed - only Inactive / Correction
2. Correction bina Reason ke mat bhejo
3. Real WhatsApp API mat jodo, Log + DB Save karo
4. Bulk me 50 se zyada mat bhejo
5. public/ me file mat banao, Colors 11-design V2 ke hi use karo
6. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Corrections, Total Notifications, Pending Notify
- Correction Button Orange, Notify Button Blue, Card Radius 16px

## Eval - Must Pass Before Commit
Run 09-evals/epic06/golden-tests-STORY-605.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-605] Notice / Homework Correction + Notification
- Push: git push -u origin feature/STORY-605-correction-notification
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
