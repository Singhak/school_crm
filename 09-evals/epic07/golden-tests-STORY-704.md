# Golden Tests - STORY-704 - Google Login + Guard
## Epic 07 - Auth + Onboarding + Notification

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Google User test@gmail.com, Mobile 9876543210

## Test 1 - Google Login Works
Steps: Continue with Google dabao -> Google Auth -> Allow
Expected: Login ho, Session bane, Redirect /dashboard ya /onboarding

## Test 2 - First Time Google Par Mobile Maango
Steps: Pehli baar Google se login karo (naya Google ID)
Expected: Ek baar Mobile Number maango, Save karo, Dobara mat maango

## Test 3 - Adhura Onboarding Par Dashboard Blocked
Steps: Onboarding adhura User se /dashboard kholo
Expected: Redirect /onboarding ho, Dashboard mat khule

## Test 4 - Role Guard Works
Steps: Teacher User se /admin kholne ki koshish karo
Expected: Access Denied / Redirect apne Dashboard par

## Test 5 - 401 Par Redirect + Toast, Bada Banner Nahi
Steps: Logout karke /dashboard kholo ya Token delete karke API call karo
Expected: Redirect /login + Toast "Your session has expired. Please log in again.", Bada red banner NA dikhe

## Test 6 - Logout Works, Back Button Se Dashboard Na Khule
Steps: Logout karo -> Back Button dabao
Expected: Dashboard mat khule, /login hi dikhe

## Test 7 - UI Premium + English Only
Expected: Sab text Standard English me, Koi Hinglish nahi

## Pass Criteria
Test 1, 2, 3, 4, 5, 6 Pass hone chahiye - Critical.
