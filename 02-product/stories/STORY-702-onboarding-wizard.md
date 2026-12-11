# STORY-702 - Onboarding Wizard - 4 Steps
## Epic 07 - Auth + Onboarding + Notification

### As a
School Admin / Principal

### I Want
To complete Onboarding in 4 Steps via Link, so my School setup ho jaye aur Dashboard khule.

### So That
- School setup 5 minute me ho
- Beech me chhod sakun, wapas aakar wahi se continue kar sakun
- Adhura Onboarding par Dashboard na khule

## Acceptance Criteria
1. Link Open: /onboarding?token=XYZ -> Token check, Expired Token -> Error "This onboarding link has expired. Please contact support." + No Form
2. OTP Verify: Mobile par OTP bhejo, Verify ke baad hi Step 1 khule, Bina OTP ke Step 1 mat kholo
3. Step 1 School Details: School Name, City, Medium Hindi/English/Both, Total Students -> Save & Continue
4. Step 2 Admin Account: Admin Name, Mobile, Password -> Save & Continue, Password bcrypt hash hoga
5. Step 3 Classes: Class 1-12 tick karo, Section A/B auto create hoga -> Save & Continue
6. Step 4 Invite + Import: Teacher Mobile -> Invite Link, Student CSV Import / Manual, Skip allowed -> Finish
7. Save & Continue: Har Step save hoga, Refresh karne par wahi Step khulega, Progress bar 25% / 50% / 75% / 100% dikhega
8. Finish: onboardingComplete = true -> Redirect /dashboard, Dobara /onboarding kholne par Redirect /dashboard

## Out of Scope
- Login OTP - STORY-703 (is story me sirf Onboarding OTP)
- Google Login - STORY-704
- Notification Full - STORY-705

## Data Model
- Uses School + User from 701, No new model, Update School.onboardingStep, onboardingComplete
- Do NOT modify existing models, Do NOT create duplicate School
- Migration: None, reuse 022

## UI
- File: client/src/pages/Onboarding.jsx
- Component: client/src/components/OnboardingStepper.jsx
- Guideline: 11-design/ui-guidelines.md V3 Premium, Left Blue Panel + Right Form, Stepper 1-4 upar

## API
- GET /api/onboarding?token=
- POST /api/onboarding/verify-otp
- POST /api/onboarding/step1, step2, step3, step4
- GET /api/onboarding/progress?token=
