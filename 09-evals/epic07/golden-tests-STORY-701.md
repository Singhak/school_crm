# Golden Tests - STORY-701 - Landing + Super Admin
## Epic 07 - Auth + Onboarding + Notification

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Lead - Greenwood School, Principal Anil, Mobile 9876543210

## Test 1 - Landing Page Public Opens Without Login
Steps: Bina login ke / kholo
Expected: Hero, Features, Pricing, Demo, Book Free Demo Button dikhe, Login maange bina

## Test 2 - Book Demo Saves Lead
Steps: Book Demo Form bharo - School Greenwood, Principal Anil, Mobile 9876543210, City Lucknow -> Submit
Expected: Lead bane, Status New, Toast "Demo request received. We will contact you soon."

## Test 3 - Public Sign Up Blocked
Steps: /signup kholo
Expected: Error "Sign up is not available. Please book a demo." + Redirect / par

## Test 4 - Super Admin Create School Creates Token Link
Steps: Super Admin se Lead Approve karo -> Create School dabao
Expected: School bane, Onboarding Token bane, 24h expiry ho, WhatsApp Log + DB Entry bane

## Test 5 - Duplicate Mobile Blocked
Steps: Same Mobile se dobara School banao
Expected: Error, DB me doosri Entry nahi banni chahiye

## Test 6 - UI Premium + English Only
Expected: Sidebar nahi, Landing alag design, Sab text Standard English me, Koi Hinglish nahi

## Test 7 - No Big Red Banner
Steps: Page Reload karo
Expected: Bada red banner nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4 Pass hone chahiye - Critical.
