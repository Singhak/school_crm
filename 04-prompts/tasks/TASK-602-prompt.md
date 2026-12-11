# TASK-602 - Notice Board + Announcement

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-602-notice-board.md
2. 05-skills/skill-dashboard/SKILL.md
3. 09-evals/epic06/golden-tests-STORY-602.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium
5. Existing code - server/ - REUSE patterns

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-602-notice-board
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Notice Page - client/src/pages/NoticeList.jsx
- Create Notice Form: Title, Message, Class All / Specific, Publish Date, Priority Normal / Important
- List: Filter Class, Priority, Important Top par, Red Border + Badge
- Detail: Title, Message, Class, Date, Priority, Created By
- Inactive Button - Delete Button NOT allowed

### 2. API - server/features/dashboard/
- POST /api/notices
- GET /api/notices?class=&priority=
- GET /api/notices/:id
- PUT /api/notices/:id

### 3. Model
- Notice - title, message, className, publishDate, priority, createdBy, status
- Migration: server/migrations/019-create-notice.js
- Do NOT modify existing models

### 4. Service + Component
- client/src/services/dashboardService.js - Add createNotice(), getNotices(), getNotice(), updateNotice()
- client/src/components/NoticeCard.jsx

## Guardrails
1. Title / Message empty -> Error "Title / Message required hai"
2. Notice Delete NOT allowed - only Inactive
3. public/ me file mat banao, Colors 11-design V2 ke hi use karo
4. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Notices, Important, Active, Inactive
- Notice Card Radius 16px, Important Red Border

## Eval - Must Pass Before Commit
Run 09-evals/epic06/golden-tests-STORY-602.md and report Pass/Fail for each of 7 tests.

## Commit + PR
- Commit: [STORY-602] Notice Board + Announcement
- Push: git push -u origin feature/STORY-602-notice-board
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
