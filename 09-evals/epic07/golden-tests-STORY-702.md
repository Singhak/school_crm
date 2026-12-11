# Golden Tests - STORY-702 - Onboarding Wizard
## Epic 07 - Auth + Onboarding + Notification

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: School Greenwood, Token valid 24h, Mobile 9876543210

## Test 1 - Onboarding Without OTP Blocked
Steps: Bina OTP ke /onboarding?token=XYZ kholo, Step 1 dekhne ki koshish karo
Expected: Step 1 mat khule, Pehle OTP Verify maango

## Test 2 - Expired Token Blocked
Steps: Expired Token wala Link kholo
Expected: Error "This onboarding link has expired. Please contact support." + No Form

## Test 3 - 4 Steps Save & Continue Works
Steps: Step 1 School Details -> Save, Step 2 Admin -> Save, Step 3 Classes -> Save, Step 4 Invite -> Finish
Expected: Har Step save ho, Progress 25% -> 50% -> 75% -> 100% dikhe

## Test 4 - Refresh Par Wahi Step Khule
Steps: Step 3 par Refresh karo
Expected: Wapas Step 3 hi khule, Step 1 se start na ho

## Test 5 - Finish Par Dashboard Khule, Dobara Onboarding Na Khule
Steps: Finish karo -> Dashboard khule, Phir /onboarding kholo
Expected: Redirect /dashboard ho, Onboarding dobara na khule

## Test 6 - Adhura Onboarding Par Dashboard Blocked
Steps: Step 2 par /dashboard kholne ki koshish karo
Expected: Redirect /onboarding ho, Dashboard mat khule

## Test 7 - UI Premium + English Only
Expected: Left Blue Panel + Right Form, Stepper 1-4, Sab text Standard English me

## Test 8 - No Big Red Banner
Steps: Page Reload karo
Expected: Bada red banner nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4, 5, 6 Pass hone chahiye - Critical.
