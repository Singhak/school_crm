# EPIC-07 - Auth + Onboarding + Notification
## School CRM - Epic 07

### Epic ID
EPIC-07

### Status
Not Started - 701 to 705 Pending

### Owner
Team Lead - Anil Singh

### Target School
200-1500 students, Hindi + English Medium, Private School

---

## 1. Problem
Abhi tak CRM me koi proper entry gate nahi hai.
- Landing Page se koi School kaise aayega, pata nahi
- Onboarding kab khulega, kisko dikhega, pata nahi
- Login me sirf ek tarika hai, Parent ka Gmail nahi hota, Staff ko OTP mehengi lagti hai
- Notification sirf andar dikhta hai, Parent tak WhatsApp par nahi pahunchta
- Fake School Sign Up karke DB ganda kar sakta hai

## 2. Goal
Sahi entry gate banana.
- Landing Page sirf dikhane ke liye, Sign Up open nahi
- Onboarding sirf tab khule jab Super Admin ne School create kiya ho ya Demo confirm hua ho
- Login Hybrid ho — Parent ke liye Mobile OTP, Staff ke liye Google + OTP
- Notification 3 layer ho — In-App + WhatsApp + FCM Ready
- Onboarding adhura ho toh Dashboard na khule

## 3. Users
- Super Admin (Infynetic Team) — School create karega, Onboarding Link bhejega
- School Admin / Principal — Onboarding complete karega, Dashboard dekhega
- Teacher — Google / OTP se login karega
- Parent — Mobile OTP se login karega (Phase 2, abhi sirf WhatsApp Notification)

## 4. Stories In This Epic

| Story | Title | Status | Skill | Eval |
|---|---|---|---|---|
| STORY-701 | Landing + Book Demo + Super Admin Create School | Pending | skill-auth-onboarding | golden-tests-STORY-701.md |
| STORY-702 | Onboarding Wizard - 4 Steps | Pending | skill-auth-onboarding | golden-tests-STORY-702.md |
| STORY-703 | Mobile OTP Login - WhatsApp OTP | Pending | skill-auth-onboarding | golden-tests-STORY-703.md |
| STORY-704 | Google Login + Session + Role Guard | Pending | skill-auth-onboarding | golden-tests-STORY-704.md |
| STORY-705 | Notification System - In-App + WhatsApp + FCM Ready | Pending | skill-auth-onboarding + skill-notification | golden-tests-STORY-705.md |

### Story Order - Run One By One
```
701 Landing + Super Admin -> 702 Onboarding Wizard -> 703 OTP Login -> 704 Google Login + Guard -> 705 Notification
```
- Ek time par ek Developer, ek Story, ek Task
- Har Story: Branch from develop -> Eval Pass -> Commit -> PR to develop -> Merge
- Agli Story tabhi shuru karo jab pichhli Merge ho gayi ho

## 5. Features - Summary

### 701 - Landing + Super Admin
- Public Landing Page: Hero, Features, Pricing, Demo Video, Testimonials, Book Free Demo Form
- Book Demo Form: School Name, Principal Name, Mobile, City, Students Count -> Saved as Lead, Status New
- Super Admin Panel: Lead List, Approve / Reject, Create School Button
- Create School: School Name + Principal Mobile -> System Onboarding Token Link banata hai -> WhatsApp par Link bheja jata hai
- Public Sign Up NOT allowed - Sirf Super Admin School bana sakta hai

### 702 - Onboarding Wizard
- Link: /onboarding?token=XYZ, Token 24 hours valid, OTP Verify ke baad hi khulega
- Step 1 School Details: School Name, City, Medium Hindi/English, Total Students
- Step 2 Admin Account: Admin Name, Mobile, Password
- Step 3 Classes: Class 1-12 tick, Section A/B auto create
- Step 4 Invite Teachers + Import Students: Teacher Mobile -> Invite Link, Student CSV Import / Manual, Skip allowed
- Save & Continue: Har Step save hoga, beech me chhod sakte ho, wapas aane par wahi Step khulega
- Complete hone par onboardingComplete = true -> Redirect /dashboard

### 703 - OTP Login
- Login Page: Mobile Number + Send OTP Button (Primary)
- OTP 6-digit, 5 min expiry, WhatsApp se bhejo, SMS fallback
- 3 baar galat OTP -> 10 min block
- OTP Verify -> Session create -> Role check -> Dashboard / Onboarding

### 704 - Google Login + Session + Guard
- Login Page: Continue with Google Button (Secondary, Staff ke liye)
- Google se login par bhi ek baar Mobile Number maango, taaki Parent-Student link bane
- Session: JWT, 7 days, Refresh token
- Guard: onboardingComplete == false -> /onboarding par redirect, Dashboard mat kholo
- Role Guard: Super Admin / School Admin / Teacher / Parent alag-alag pages dekhenge

### 705 - Notification System
- In-App: Bell icon, Unread count, List, Mark as Read
- WhatsApp: WABA se Template Message — Fees, Absent, Result, Homework, Notice
- FCM Ready: PWA install wale ko Push ke liye token save karo, MVP me sirf token save, Push Phase 2 me
- SMS Fallback: WhatsApp fail hone par SMS bhejo
- Notification History: Kaunsi Notification kisko, kab, kis channel se gayi

## 6. Data Models

### Lead - From 701
- schoolName, principalName, mobile, city, studentCount, status (New / Contacted / Approved / Rejected), createdAt

### School - From 701 + 702
- name, city, medium (Hindi / English / Both), totalStudents, onboardingToken, onboardingTokenExpiry, onboardingComplete (false/true), onboardingStep (1-4), createdBy SuperAdmin

### User - From 702 + 703 + 704
- name, mobile, email (optional, Google se aayega), role (SuperAdmin / SchoolAdmin / Teacher / Parent), passwordHash (OTP wale ke liye empty ho sakta hai), googleId, schoolId, isActive

### Otp - From 703
- mobile, otpHash, expiresAt, attempts, purpose (Login / Onboarding), status (Pending / Verified / Expired / Blocked)

### Notification - From 705 (Reuse Epic 06 model, extend karo)
- type, refId, schoolId, studentId, userId, message, channel (InApp / WhatsApp / SMS / FCM), status (Pending / Sent / Failed / Read), sentAt, sentBy

### Rules
- Student / Fee / Attendance / Teacher / Exam / Notice / Homework models ko mat badlo
- Public Sign Up kabhi mat kholo, sirf Super Admin School bana sakta hai
- Onboarding Token bina OTP ke mat kholo
- OTP ko plain text me DB me mat rakho, hash karke rakho
- Password ko plain text me mat rakho, bcrypt se hash karo
- Ek Mobile Number se ek hi School Admin banega, duplicate mat banao

## 7. APIs - Summary

### 701
- POST /api/leads (Public, Book Demo)
- GET /api/admin/leads (Super Admin only)
- POST /api/admin/schools (Super Admin only, Create School + Token + WhatsApp Link)
- GET /api/admin/schools

### 702
- GET /api/onboarding?token=
- POST /api/onboarding/verify-otp
- POST /api/onboarding/step1, step2, step3, step4
- GET /api/onboarding/progress?token=

### 703
- POST /api/auth/send-otp
- POST /api/auth/verify-otp
- POST /api/auth/logout

### 704
- POST /api/auth/google
- GET /api/auth/me
- GET /api/auth/session

### 705
- GET /api/notifications?userId=
- POST /api/notifications/mark-read
- POST /api/notifications/send (Super Admin / School Admin)
- POST /api/notifications/whatsapp (WABA)

### Response Format - All APIs
- Success: { success: true, data: {...} }
- Error: { success: false, message: "..." } — Message Standard English me, Hinglish nahi

## 8. UI - Common Rules
- Guideline: 11-design/ui-guidelines.md V3 Premium - 100% follow
- Stack: React + Tailwind, client/ only, public/ me nahi
- Language: Standard English Only — UI me Hinglish banned hai, Section 7 of V3 dekho
- Layout: Landing alag, Onboarding alag (Left Welcome + Right Form), App alag (Sidebar 260px / 72px + Topbar 64px)
- Landing: Hero + Features + Pricing + Demo + Testimonials + Book Demo Form
- Onboarding: Stepper upar 1-4, Left Blue Panel + Right Form, Save & Continue, Skip allowed Step 4 me
- Login: Mobile OTP Primary bada Button, Google Secondary, OR divider
- Notification: Bell icon Topbar me, Unread badge Red, Dropdown List
- Error: No big red banner. 401 -> Redirect /login + Toast. Server Down -> Small Toast + Retry. Section 8 of V3 dekho.
- Mobile: Landing 1 Column, Onboarding 1 Column (Left Panel hide, Stepper compact), Login 1 Column, Bottom Nav App me

## 9. Skills Used
- 05-skills/skill-auth-onboarding/SKILL.md - For 701 to 705
- 05-skills/skill-notification/SKILL.md - For 705, reuse karo

## 10. Stories + Evals - File Paths
- Stories: 02-product/stories/STORY-701-landing-superadmin.md, STORY-702-onboarding-wizard.md, STORY-703-otp-login.md, STORY-704-google-login-guard.md, STORY-705-notification-system.md
- Evals: 09-evals/epic07/golden-tests-STORY-701.md, 702.md, 703.md, 704.md, 705.md
- Tasks: TASK-701, TASK-702, TASK-703, TASK-704, TASK-705 prompts - one by one

## 11. Out of Scope - Epic 07 Me Nahi
- Parent App - Epic 08 me, abhi Web + WhatsApp hi
- Real SMS Gateway Full Integration - MVP me Log + Mock, Real Gateway Phase 2 me
- Payment / Subscription - Alag Epic, abhi Free Demo hi
- Multi-School Switch - Ek User ek School hi, Switch alag Epic

## 12. Definition of Done - Epic 07 Complete Tabhi Hoga Jab
- [ ] 701, 702, 703, 704, 705 sab develop me Merge ho gaye
- [ ] Har Story ka Eval Pass hai
- [ ] Har Story ka PR develop ko hai, main ko nahi
- [ ] Public Sign Up blocked hai, sirf Super Admin School bana sakta hai
- [ ] Onboarding adhura ho toh Dashboard nahi khulta
- [ ] OTP plain text me DB me nahi hai
- [ ] Koi Hinglish UI text nahi hai, sab Standard English hai
- [ ] Koi bada red banner nahi hai, Toast + Redirect pattern hai
- [ ] UI 11-design V3 ke hisab se Premium hai

## 13. Next Epic After This
- Epic 08 - Parent Portal / PWA App + FCM Push
- Decision pending - Team Lead will decide after Epic 07 complete
