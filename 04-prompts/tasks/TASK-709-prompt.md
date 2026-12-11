# TASK-709 - Firebase Auth + FCM - Login + OTP + Push

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.
701-705 DONE Hai, 706 + 707 + 708 DONE hone chahiye tabhi 709 shuru karo.

## Read These Files FIRST - Do Not Skip
1. 02-product/roles/FIREBASE-AUTH-FCM-SETUP-709.md
2. 02-product/stories/STORY-709-firebase-auth-fcm.md
3. 09-evals/epic07/golden-tests-STORY-709.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V3 Premium - Standard English Only, No big red banner
5. Existing code - client/src/pages/Login.jsx, server/features/auth/ from 701-705 - REUSE, Do NOT delete WhatsApp OTP Fallback

If any file is missing, STOP and tell me which file is missing.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-709-firebase-auth-fcm
- Never branch from main or another feature branch
- DB: docker compose up -d
- Frontend: client/ - React + Tailwind only, NO public/
- Backend: server/ - Express + Mongoose + Firebase Admin SDK

## Task - What To Build
### 1. Firebase Setup - Frontend
- Install: npm install firebase
- File: client/src/services/firebase.js - Firebase Config from .env (VITE_FIREBASE_*) + init Auth + Messaging
- File: client/src/components/FCMSetup.jsx - getToken() + POST /api/notifications/fcm-token

### 2. Firebase Setup - Backend
- Install: npm install firebase-admin
- File: server/services/firebaseAdmin.js - Admin SDK init from .env (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY)
- Private Key ko kabhi GitHub par mat dalo, .gitignore me daalo, .env me rakho

### 3. Login - client/src/pages/Login.jsx Update Karo
- Phone OTP: Firebase signInWithPhoneNumber + reCAPTCHA -> Verify -> idToken -> POST /api/auth/firebase-verify
- Google: Firebase signInWithPopup (Google) -> idToken -> POST /api/auth/firebase-verify
- WhatsApp OTP Fallback: Firebase SMS 60 sec me na aaye toh "Send OTP on WhatsApp" Button dikhao, 703 ka Fallback use karo, Delete mat karo

### 4. API - server/features/auth/
- POST /api/auth/firebase-verify - Body: { idToken } -> Admin SDK verifyIdToken() -> MongoDB User find/create by mobile/email + firebaseUid -> Check role, onboardingComplete, extraRoles -> Return App JWT (30 days) + User
- POST /api/notifications/fcm-token - Body: { fcmToken } -> Save to User.fcmTokens Array, Duplicate mat banao
- POST /api/notifications/send - Ab FCM bhi bhejega via Admin SDK send(), FCM fail ho toh WhatsApp Fallback
- GET /api/auth/me - role + extraRoles + fcmTokens count

### 5. Model
- Uses User from 701-705, Add fields: firebaseUid, fcmTokens: [String], lastLoginAt
- OTP Model ko Delete mat karo, Fallback ke liye rakho
- Do NOT create Firestore collections for School Data, MongoDB hi Source of Truth hai
- Migration: server/migrations/027-add-firebaseUid-fcmTokens.js

### 6. Service
- client/src/services/authService.js - Add firebaseVerify(idToken), saveFCMToken(fcmToken)
- client/src/services/notificationService.js - FCM Token save + send

## Guardrails
1. OTP ko MongoDB me mat rakho, Firebase hi verify karega
2. Firestore me School Data mat rakho, MongoDB hi rahega
3. Private Key ko GitHub par mat dalo, .gitignore me daalo
4. FCM Token ko Log me mat print karo, sirf DB me save karo
5. Session 30 din ka rakho, har baar OTP mat mango - Access Token 1h expire par POST /api/auth/refresh se Silent Refresh karo, Bina OTP ke
6. New Device par OTP mandatory hai - Purane Device ka Refresh Token naye Device par kaam nahi karega
7. Logout par Refresh Token delete / revoke karo, Agli baar OTP mandatory
8. UI me Hinglish mat likho, sab Standard English
9. Bada red banner mat banao, Toast + Redirect use karo
10. public/ me file mat banao, Colors 11-design V3 ke hi use karo

## UI - 11-design V3 Premium
- Layout: Login Page - Mobile OTP Primary (Firebase), OR divider, Google Secondary, WhatsApp Fallback Button neeche chhota

## Cost - Yaad Rakho
- Phone OTP Blaze Plan me billed hai, $0.01-$0.07 / SMS India, First 10 / Day FREE - Firebase Console me $10 Budget Alert lagao
- FCM FREE hai, Unlimited hai
- Session lambi rakho taaki OTP cost bache

## Eval - Must Pass Before Commit
Run 09-evals/epic07/golden-tests-STORY-709.md and report Pass/Fail for each of 11 tests.

## Commit + PR
- Commit: [STORY-709] Firebase Auth + FCM - Login + OTP + Push
- Push: git push -u origin feature/STORY-709-firebase-auth-fcm
- PR to develop only, NOT to main, with Eval + Screenshots
- Do NOT merge yourself

## Output
1. Files created / changed
2. Eval results
3. Screenshots / How to test
4. PR link
