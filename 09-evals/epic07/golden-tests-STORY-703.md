# Golden Tests - STORY-703 - OTP Login
## Epic 07 - Auth + Onboarding + Notification

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Mobile 9876543210, OTP 123456 (Test OTP, DB me hash hoga)

## Test 1 - Send OTP Works
Steps: Mobile 9876543210 dalo -> Send OTP dabao
Expected: Toast "OTP sent to your mobile number.", DB me OTP Hash bane, Plain text nahi hona chahiye

## Test 2 - Invalid Mobile Blocked
Steps: Mobile 123 dalo
Expected: Error "Please enter a valid 10-digit mobile number.", DB me Entry nahi banni chahiye

## Test 3 - Correct OTP Login Success
Steps: Sahi OTP dalo -> Verify
Expected: Session bane, JWT mile, Redirect /dashboard ya /onboarding (onboardingComplete ke hisab se)

## Test 4 - Wrong OTP Blocked
Steps: Galat OTP dalo
Expected: Error "Invalid OTP. Please try again."

## Test 5 - 3 Wrong Attempts Block 10 Min
Steps: 3 baar galat OTP dalo
Expected: Error "Too many attempts. Please try again after 10 minutes.", 4th try bhi block ho

## Test 6 - Expired OTP Blocked
Steps: 5 min purana OTP dalo (DB me expiry change karke test karo)
Expected: Error "OTP has expired. Please request a new OTP."

## Test 7 - UI Premium + English Only
Expected: Mobile OTP Primary bada Button, Google Secondary, Sab text Standard English me

## Test 8 - No Big Red Banner
Steps: Page Reload karo
Expected: Bada red banner nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4, 5, 6 Pass hone chahiye - Critical.
