# TASK-303 - Absent Notification - WhatsApp

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-303-absent-notification.md
2. 05-skills/skill-attendance/SKILL.md
3. 05-skills/skill-notification/SKILL.md - WhatsApp rules, duplicate protection
4. 09-evals/epic03/golden-tests-STORY-303.md - You must pass ALL these tests
5. 11-design/ui-guidelines.md - V2 Premium
6. Existing code - server/features/attendance/attendance-model.js - REUSE

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-303-absent-notification
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose

## Task - What To Build
### 1. Absent List Page - client/src/pages/AbsentList.jsx
- Absent List: Today / Selected Date ke Absent only, Present NOT show
- Each Row: Student Naam, Class, Mobile, Date, Last Alert Date, Alert Button
- Bulk Alert Button upar - Max 50

### 2. Single + Bulk Alert
- Click Alert Button -> Alert sent (MVP: Log + DB Save, no real WhatsApp API)
- Button Disable + "Alert bhej diya", Success Green
- Duplicate same day -> Error "Aaj Alert pehle hi bheja gaya hai"
- Message Template: Namaste, {Parent Naam} ji, {Student Naam} (Class {Class}) aaj {Date} ko School nahi aaya hai. Kripya batayein, kya wajah hai? - {School Naam}

### 3. API - server/features/attendance/
- GET /api/attendance/absent?date=&class=
- POST /api/attendance/notify/:studentId
- POST /api/attendance/notify/bulk
- GET /api/attendance/notify/history?studentId=

### 4. Model
- New: AttendanceReminder - studentId, attendanceId, date, message, channel=WhatsApp, status, sentAt, sentBy
- Do NOT modify Student / Attendance models

### 5. Service + Component
- client/src/services/attendanceService.js + notificationService.js - Add getAbsent(), sendAlert(), sendBulkAlert()
- client/src/components/AbsentCard.jsx

## Guardrails
1. Present wale ko Alert mat bhejo
2. Ek din me ek Student ko 1 Alert hi bhejo
3. Real WhatsApp API mat jodo, Log + DB Save karo
4. Bulk me 50 se zyada mat bhejo
5. Reminder ka Data DB me save karo, bina save kiye mat chhodo
6. public/ me file mat banao, Colors 11-design V2 ke hi use karo
7. Failed to fetch nahi aana chahiye

## UI - 11-design V2 Premium
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Stats Cards: Total Absent, Alert Sent Today, Pending Alert, Total Students
- Each Card me Icon, Button 44px, Input 44px, Radius 16px

## Eval - Must Pass Before Commit
Run 09-evals/epic03/golden-tests-STORY-303.md and report Pass/Fail for each of 7 tests. If ANY fails, fix and re-test.

## Commit + PR
- Commit: [STORY-303] Absent Notification - WhatsApp
- Push: git push -u origin feature/STORY-303-absent-notification
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
