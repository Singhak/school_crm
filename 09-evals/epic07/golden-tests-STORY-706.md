# Golden Tests - STORY-706 - Owner + Principal Split
## Epic 07 Add-on - 701-705 DONE Hai

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Owner - Ramesh, Principal - Suresh, Teacher - Anil

## Test 1 - Owner Dashboard Opens, Fees Report Shows
Steps: Owner login karo -> /owner-dashboard kholo
Expected: Total Fees Collected Today, Pending Fees, Daily Collection Table dikhe

## Test 2 - Owner Cannot Mark Attendance
Steps: Owner se /teacher/attendance kholne ki koshish karo
Expected: 403 + Toast "You do not have access to this page.", DB me Entry nahi banni chahiye

## Test 3 - Principal Dashboard Opens, Leave Approve Works
Steps: Principal login karo -> /principal-dashboard kholo -> Leave Approve dabao
Expected: Leave Approved ho, Status Approved ho jaye

## Test 4 - Principal Cannot Collect Fees
Steps: Principal se POST /api/fees/collect karo
Expected: 403, Receipt nahi banna chahiye

## Test 5 - Principal Cannot Edit Fees Structure
Steps: Principal se Fees Structure Edit karo
Expected: 403

## Test 6 - Old School Admin Migrate Works
Steps: Old School Admin login karo
Expected: Ek baar Owner ya Principal chunna pade, Chunne ke baad wahi Dashboard khule, Data delete nahi hona chahiye

## Test 7 - UI Premium + English Only
Expected: Sab text Standard English me, Koi Hinglish nahi, Bada red banner nahi

## Pass Criteria
Test 1, 2, 3, 4, 5, 6 Pass hone chahiye - Critical.
