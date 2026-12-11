# STORY-705 - Notification System - In-App + WhatsApp + FCM Ready
## Epic 07 - Auth + Onboarding + Notification

### As a
Parent / Teacher / School Admin

### I Want
To get Notification In-App + WhatsApp par, so Fees, Absent, Result miss na ho.

### So That
- Parent ko App khole bina pata chale
- Teacher ko bhi Notification mile
- History rahe ki kisko kab kya bheja

## Acceptance Criteria
1. In-App: Bell icon Topbar me, Unread count Red badge, Click par Dropdown List, Mark as Read Button, Read hone par badge kam ho
2. WhatsApp: Fees Reminder, Absent, Result, Homework, Notice ke liye WABA Template se bhejo (MVP: Log + DB Save, Real WABA Phase 2 me), Success Toast "Notification sent successfully."
3. FCM Ready: PWA install wale ka FCM Token save karo, MVP me Push mat bhejo, sirf token DB me save karo
4. SMS Fallback: WhatsApp fail hone par SMS bhejo (MVP: Log + DB Save)
5. Notification History: List me dikhe - To, Message, Channel (InApp / WhatsApp / SMS / FCM), Status (Pending / Sent / Failed / Read), Sent At
6. Duplicate Notification: Same Type + Same Student + Same Day dobara mat bhejo -> Error "Notification has already been sent."
7. Bulk Max 50: Ek baar me 50 se zyada mat bhejo

## Out of Scope
- Real SMS Gateway Full Integration - Phase 2
- Real FCM Push - Phase 2, abhi sirf token save
- Parent App - Epic 08

## Data Model
- New: Notification - type, refId, schoolId, studentId, userId, message, channel, status, sentAt, sentBy (Reuse Epic 06 model, extend karo)
- Do NOT modify existing models
- Migration: server/migrations/024-create-notification.js (agar 06 me nahi bana toh)

## UI
- File: client/src/pages/NotificationHistory.jsx
- Component: client/src/components/BellIcon.jsx, NotificationDropdown.jsx
- Guideline: 11-design/ui-guidelines.md V3 Premium, Standard English Only

## API
- GET /api/notifications?userId=
- POST /api/notifications/mark-read
- POST /api/notifications/send
- POST /api/notifications/whatsapp
