# TASK-705 - Notification System - In-App + WhatsApp + FCM Ready

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-705-notification-system.md
2. 05-skills/skill-auth-onboarding/SKILL.md
3. 05-skills/skill-notification/SKILL.md - WhatsApp rules, duplicate protection
4. 09-evals/epic07/golden-tests-STORY-705.md - You must pass ALL these tests
5. 11-design/ui-guidelines.md - V3 Premium - Standard English Only, No big red banner
6. Existing code - server/features/auth/notification-model.js, Epic 06 Notification - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-705-notification-system
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. In-App Notification - Topbar me Bell Icon
- Bell icon, Unread count Red badge, Click par Dropdown List, Mark as Read Button, Read hone par badge kam ho

### 2. WhatsApp Notification
- Fees Reminder, Absent, Result, Homework, Notice ke liye WABA Template se bhejo (MVP: Log + DB Save, Real WABA Phase 2 me)
- Success Toast "Notification sent successfully."

### 3. FCM Ready
- PWA install wale ka FCM Token save karo, MVP me Push mat bhejo, sirf token DB me save karo

### 4. SMS Fallback
- WhatsApp fail hone par SMS bhejo (MVP: Log + DB Save)

### 5. Notification History
- List: To, Message, Channel (InApp / WhatsApp / SMS / FCM), Status (Pending / Sent / Failed / Read), Sent At

### 6. API - server/features/auth/
- GET /api/notifications?userId=
- POST /api/notifications/mark-read
- POST /api/notifications/send
- POST /api/notifications/whatsapp

### 7. Model
- Notification - type, refId, schoolId, studentId, userId, message, channel, status, sentAt, sentBy (Reuse Epic 06 model, extend karo)
- Do NOT modify existing models

### 8. Service + Component
- client/src/services/notificationService.js - Add getNotifications(), markRead(), sendNotification(), sendWhatsApp()
- client/src/components/BellIcon.jsx, NotificationDropdown.jsx

## Guardrails
1. Duplicate Notification same Type + Same Student + Same Day mat bhejo -> Error "Notification has already been sent."
2. Bulk me 50 se zyada mat bhejo
3. Real SMS Gateway Full Integration mat jodo, Log + DB Save karo
4. Real FCM Push mat bhejo MVP me, sirf token save karo
5. UI me Hinglish mat likho, sab Standard English
6. Bada red banner mat banao, Toast + Redirect use karo
7. public/ me file mat banao, Colors 11-design V3 ke hi use karo

## UI - 11-design V3 Premium
- Layout: Sidebar 260px / 72px + Topbar 64px, Bell icon Topbar me, History Page me Stats Cards
- Notification Card Radius 16px, Unread Blue Dot

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-STORY-705.md and report Pass/Fail for each of 8 tests.

## Commit + PR
- Commit: [STORY-705] Notification System - In-App + WhatsApp + FCM Ready
- Push: git push -u origin feature/STORY-705-notification-system
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
