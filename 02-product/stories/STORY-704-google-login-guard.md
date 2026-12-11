# STORY-704 - Google Login + Session + Role Guard
## Epic 07 - Auth + Onboarding + Notification

### As a
School Admin / Teacher

### I Want
To login with Google and stay logged in safely, so har baar OTP na dalna pade.

### So That
- Staff ko 1 click login mile
- Galat Role wala galat Page na dekh paye
- Adhura Onboarding wala Dashboard na dekh paye

## Acceptance Criteria
1. Login Page: Continue with Google Button (Secondary), OR divider, Mobile OTP upar Primary rahega
2. Google Success: Pehli baar Google se login par ek baar Mobile Number maango -> Save karo, taaki Parent-Student link bane
3. Session: JWT 7 days, Refresh token, /auth/me se User + Role + School aaye
4. Guard: onboardingComplete == false -> /onboarding par redirect, Dashboard mat kholo
5. Role Guard: SuperAdmin -> /admin, SchoolAdmin -> /dashboard, Teacher -> /teacher-dashboard, Parent -> /parent-dashboard (Phase 2 me, abhi /dashboard par Role-wise sections hide karo)
6. 401: API se 401 aaye toh list page par bada banner MAT dikhao, /login par redirect + Toast "Your session has expired. Please log in again."
7. Logout: Token clear, Redirect /login, Back button se Dashboard mat khule

## Out of Scope
- OTP Login - STORY-703 (already done)
- Notification Full - STORY-705

## Data Model
- Uses User from 701-703, Add googleId field, No new model
- Do NOT modify existing models except User.googleId

## UI
- File: client/src/pages/Login.jsx (Google Button add), client/src/components/ProtectedRoute.jsx
- Guideline: 11-design/ui-guidelines.md V3 Premium, No big red banner, Toast + Redirect

## API
- POST /api/auth/google
- GET /api/auth/me
- GET /api/auth/session
