# STORY-709 - Firebase Auth + FCM - Login + OTP + Push
## Epic 07 Add-on - 701-705 DONE Hai, 706-708 Pending Hai, Ye Uske Baad 709 Hai

### As a
Parent / Teacher / School Admin

### I Want
To login with Firebase Phone OTP + Google, and get FCM Push, so har baar OTP na dalna pade, aur Push bhi aaye.

### So That
- OTP ka jhanjhat Firebase sambhale, hum Backend me OTP store na karein
- PWA wale ko Push aaye, WhatsApp na kholna pade

## Acceptance Criteria
1. Firebase Phone OTP Login: Mobile dalo -> Firebase SMS bheje -> OTP dalo -> Firebase Verify kare -> Backend verifyIdToken kare -> MongoDB User find/create -> App Access Token (1 hour) + App Refresh Token (30 days) mile -> Dashboard khule
2. Firebase Google Login: Continue with Google -> Firebase Verify -> Backend verifyIdToken -> Pehli baar Mobile mango -> App Access + Refresh Token mile
3. Galat / Expired Firebase Token: Backend verify fail ho -> 401 + Toast "Your session has expired. Please log in again.", Dashboard mat khule
4. Session 30 Days - Silent Refresh: Login ke baad 30 din tak OTP mat mango, Remember Device kaam kare. Access Token (1 hour) expire hone par Frontend POST /api/auth/refresh { refreshToken } karega -> Naya Access Token milega, Bina OTP ke, Bina Logout / Login ke. User ko pata bhi nahi chalega.
5. Refresh Token 30 Days Expire Hone Par: Refresh Token bhi 30 din baad expire hoga -> Tab OTP mango, Mobile pre-filled dikhega, 1 tap par OTP aayega, Dobara pura Login nahi karna padega. Logout karne par Refresh Token delete hoga, Agli baar OTP mandatory hoga.
6. New Device Par OTP Mandatory: Naye Phone / Naye Browser / App Data Clear karne par Refresh Token nahi hoga -> OTP mandatory hoga, Bina OTP ke Login nahi hoga. Purane Device ka Refresh Token naye Device par kaam nahi karega.
7. WhatsApp OTP Fallback: Firebase SMS 60 sec me na aaye toh "Send OTP on WhatsApp" Button dikhe, WhatsApp OTP se bhi login ho jaye (703 ka Fallback, Delete mat karo)
8. FCM Token Save: PWA / App Open par FCM Token bane -> POST /api/notifications/fcm-token -> MongoDB User.fcmTokens Array me save ho, 1 User ke 2 Device ho sakte hain
9. FCM Push Send: Notification bane (Fees / Absent / Homework) -> Backend Admin SDK send() kare -> Device par Push aaye -> History me Channel FCM likha jaye
10. FCM Fail -> WhatsApp Fallback: FCM fail ho ya Token na ho toh WhatsApp bhejo -> History me Channel WhatsApp likha jaye
11. Private Key Safe: Private Key GitHub par nahi hai, .gitignore me hai, .env me hai
12. Firestore Me School Data Nahi: Student / Fees / Attendance Firestore me nahi hai, MongoDB hi Source of Truth hai

## Out of Scope
- Owner + Principal Split - STORY-706
- Accountant + Receptionist - STORY-707
- Multi-Role - STORY-708
- WhatsApp Template Change - Nahi, 705 ka Template same rahega

## Data Model
- Uses User from 701-705, Add fields: firebaseUid, fcmTokens: [String], lastLoginAt
- OTP Model ko Delete mat karo, Fallback ke liye rakho
- Do NOT create Firestore collections for School Data, Do NOT modify Student / Fees models
- Migration: server/migrations/027-add-firebaseUid-fcmTokens.js

## UI
- File: client/src/pages/Login.jsx (Firebase SDK se update karo), client/src/components/FCMSetup.jsx (NEW)
- Service: client/src/services/firebase.js (NEW - Firebase Config + init), client/src/services/authService.js (firebase-verify add karo)
- Guideline: 11-design/ui-guidelines.md V3 Premium, Standard English Only

## API
- POST /api/auth/firebase-verify - Body: { idToken } -> Verify + User find/create + App Access Token (1h) + App Refresh Token (30 days) return
- POST /api/auth/refresh - Body: { refreshToken } -> Verify Refresh Token -> Naya Access Token return, Bina OTP ke, Refresh Token Rotation hoga (Purana Refresh Token expire, Naya milega)
- POST /api/auth/logout - Refresh Token delete karo, Agli baar OTP mandatory
- POST /api/notifications/fcm-token - Body: { fcmToken } -> Save to User.fcmTokens
- POST /api/notifications/send - Ab FCM bhi bhejega, pehle sirf WhatsApp + Log tha
- GET /api/auth/me - role + extraRoles + fcmTokens count aaye
