# SKILL: skill-auth-onboarding
## Auth + Onboarding + Notification - School CRM

> Ye Skill STORY-701 to STORY-705 ke liye hai.
> MVP me Public Sign Up nahi hai. Sirf Super Admin School bana sakta hai.

## 1. Purpose
School ko sahi tarike se andar lana — Landing -> Book Demo -> Super Admin Create -> Onboarding Link -> OTP -> 4 Steps -> Dashboard. Login Hybrid — OTP + Google. Notification In-App + WhatsApp + FCM Ready.

## 2. Data Models

### Lead - server/features/auth/lead-model.js
- schoolName, principalName, mobile, city, studentCount, status (New / Contacted / Approved / Rejected), createdAt

### School - server/features/auth/school-model.js
- name, city, medium (Hindi / English / Both), totalStudents, onboardingToken, onboardingTokenExpiry, onboardingComplete (false/true), onboardingStep (1-4), createdBy

### User - server/features/auth/user-model.js
- name, mobile, email, role (SuperAdmin / SchoolAdmin / Teacher / Parent), passwordHash, googleId, schoolId, isActive

### Otp - server/features/auth/otp-model.js
- mobile, otpHash, expiresAt, attempts, purpose (Login / Onboarding), status (Pending / Verified / Expired / Blocked)

### Notification - server/features/auth/notification-model.js
- type, refId, schoolId, studentId, userId, message, channel (InApp / WhatsApp / SMS / FCM), status (Pending / Sent / Failed / Read), sentAt, sentBy

## 3. Business Rules - Guardrails
1. Public Sign Up kabhi mat kholo, sirf Super Admin School bana sakta hai
2. Onboarding Token bina OTP ke mat kholo, Token 24 hours me expire hoga
3. Onboarding adhura ho toh Dashboard mat kholo, /onboarding par redirect karo
4. OTP ko plain text me DB me mat rakho, hash karke rakho, 6-digit, 5 min expiry, 3 galat -> 10 min block
5. Password ko plain text me mat rakho, bcrypt se hash karo
6. Ek Mobile se ek hi School Admin, duplicate mat banao
7. WhatsApp Template ke bina WhatsApp mat bhejo, Template WABA se approved hona chahiye
8. FCM MVP me sirf token save karo, Push Phase 2 me
9. Student / Fee / Attendance / Teacher / Exam / Notice / Homework models ko mat badlo
10. UI me Hinglish mat likho, sab Standard English, messages.js se aana chahiye

## 4. API Pattern
- POST /api/leads, GET /api/admin/leads, POST /api/admin/schools
- GET /api/onboarding?token=, POST /api/onboarding/verify-otp, POST /api/onboarding/step1-4
- POST /api/auth/send-otp, POST /api/auth/verify-otp, POST /api/auth/google, GET /api/auth/me
- GET /api/notifications, POST /api/notifications/mark-read, POST /api/notifications/send
- Response: Success { success: true, data: {...} } / Error { success: false, message: "..." } — Message Standard English me

## 5. WhatsApp Templates - WABA Approved Hone Chahiye

### Onboarding Link
```
Hello {{1}},
Your School CRM onboarding link is ready: {{2}}
This link is valid for 24 hours. Please verify with OTP to continue.
- School CRM Team
```

### OTP
```
Your School CRM OTP is {{1}}. It is valid for 5 minutes. Do not share it with anyone.
```

### Fees Reminder
```
Hello {{1}},
Fee of Rs {{2}} for {{3}} (Class {{4}}) is pending. Due Date: {{5}}.
Please pay at school or contact us.
- {{6}}
```

## 6. UI Pattern - 11-design V3
- Stack: React + Tailwind, client/ me, public/ me nahi
- Files:
  - client/src/pages/Landing.jsx
  - client/src/pages/BookDemo.jsx
  - client/src/pages/SuperAdminLeads.jsx
  - client/src/pages/Onboarding.jsx
  - client/src/pages/Login.jsx
  - client/src/components/OnboardingStepper.jsx, Toast.jsx, BellIcon.jsx
  - client/src/services/authService.js + onboardingService.js + notificationService.js
  - client/src/constants/messages.js — Sab strings yahi se
- Landing: Hero + Features + Pricing + Demo + Testimonials + Book Demo Form, 1 Column Mobile
- Onboarding: Left Blue Panel (Welcome + Benefits) + Right Form, Stepper 1-4 upar, Continue Button Blue, Skip Step 4 me
- Login: Mobile OTP Primary bada Button, OR divider, Google Secondary
- Notification: Bell icon Topbar me, Unread badge Red, Dropdown List
- Layout: Sidebar 260px / 72px Collapsed + Topbar 64px, Button 44px, Input 44px, Radius 16px Card, Label upar, Error neeche Red me, Primary Blue #1E40AF
- Error: No big red banner, 401 -> Redirect /login + Toast, Server Down -> Small Toast + Retry
- Empty State: Icon + Title + Button

## 7. Eval - Kya Pass Hona Chahiye
- Public Sign Up blocked hai
- Onboarding Token bina OTP ke nahi khulta
- Onboarding adhura ho toh Dashboard nahi khulta
- OTP plain text me DB me nahi hai
- Duplicate Mobile blocked
- Notification DB me Entry banti hai
- Koi Hinglish UI text nahi hai

## 8. Common Mistakes - Ye Mat Karna
- Public Sign Up mat kholo
- Onboarding Token ko hamesha valid mat rakho, 24h expiry rakho
- OTP plain text me mat rakho
- Login + Server error ko mix mat karo, bada red banner mat banao
- Hinglish UI text mat likho
- FCM Push MVP me mat jodo, sirf token save karo

## 9. Rule 11 - Teacher Scope Check
- Teacher ke liye Class Scope check Backend me hoga (`TeacherAssign` table se verified, sirf Frontend dropdown par depend mat karo)
- `/fees`, `/admin`, `/settings` Teacher ke liye blocked rahenge (redirect `/teacher-dashboard` + Toast)

## 10. Rule 13 - Firebase Auth Primary + WhatsApp OTP Fallback (STORY-709)
- Firebase Auth Primary (Phone OTP + Google) + `POST /api/auth/firebase-verify`, WhatsApp OTP Fallback (60 sec me SMS na aaye toh)
- OTP ko MongoDB me mat rakho (Firebase verify karega); OTP model sirf WhatsApp Fallback ke liye rakho
- Access Token 1h + Refresh Token 30d with Device ID binding & Silent Refresh (`POST /api/auth/refresh`), Logout par Refresh Token revoke (`POST /api/auth/logout`)
