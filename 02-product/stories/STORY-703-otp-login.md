# STORY-703 - Mobile OTP Login - WhatsApp OTP
## Epic 07 - Auth + Onboarding + Notification

### As a
Parent / Teacher / School Admin

### I Want
To login with Mobile OTP, so Gmail na hone par bhi login ho jaye.

### So That
- Parent ko Gmail yaad nahi rakhna pade
- Phone Number hi kaafi ho, jo Admission me pehle se hai

## Acceptance Criteria
1. Login Page: Mobile Number Input (10-digit), Send OTP Button (Primary, bada)
2. Mobile invalid -> Error "Please enter a valid 10-digit mobile number."
3. Send OTP: OTP 6-digit, 5 min expiry, WhatsApp se bhejo (MVP: Log + DB Save, Real WABA Phase 2 me), Success Toast "OTP sent to your mobile number."
4. Verify OTP: OTP Input, Verify Button, Galat OTP -> Error "Invalid OTP. Please try again."
5. 3 baar galat OTP -> Block 10 min -> Error "Too many attempts. Please try again after 10 minutes."
6. Expired OTP -> Error "OTP has expired. Please request a new OTP."
7. Verify Success -> Session create (JWT 7 days), Role check, onboardingComplete == false -> /onboarding, true -> /dashboard
8. Logout: Token clear, Redirect /login

## Out of Scope
- Google Login - STORY-704
- Notification Full - STORY-705

## Data Model
- New: Otp - mobile, otpHash, expiresAt, attempts, purpose, status
- Uses User + School from 701-702, Do NOT modify existing models
- Migration: server/migrations/023-create-otp.js

## UI
- File: client/src/pages/Login.jsx
- Guideline: 11-design/ui-guidelines.md V3 Premium, Mobile OTP Primary, Google Secondary, Standard English Only

## API
- POST /api/auth/send-otp
- POST /api/auth/verify-otp
- POST /api/auth/logout
