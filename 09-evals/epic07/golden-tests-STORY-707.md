# Golden Tests - STORY-707 - Accountant + Receptionist
## Epic 07 Add-on - 701-705 DONE Hai

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Accountant - Ramesh, Receptionist - Suresh, Student - A, Fees Due 5000

## Test 1 - Accountant Can Collect Fees
Steps: Accountant login karo -> Fees Collect karo -> Receipt Print karo
Expected: Success, Receipt bane, DB Entry bane, Collected Today badhe

## Test 2 - Accountant Cannot Do Marks Entry
Steps: Accountant se POST /api/exam/marks karo
Expected: 403, DB me Entry nahi banni chahiye

## Test 3 - Receptionist Can Add Enquiry
Steps: Receptionist login karo -> Enquiry Add karo
Expected: Success, DB Entry bane, Enquiry List me dikhe

## Test 4 - Receptionist Cannot Collect Fees
Steps: Receptionist se POST /api/fees/collect karo
Expected: 403, Receipt nahi banna chahiye

## Test 5 - Receptionist Cannot Assign Teacher
Steps: Receptionist se POST /api/teachers/assign karo
Expected: 403

## Test 6 - Accountant Cannot Create Notice
Steps: Accountant se POST /api/notices karo
Expected: 403 (Fees Reminder alag hai, wo 705 me hai)

## Test 7 - UI Premium + English Only
Expected: Accountant Dashboard me Fees Cards, Receptionist Dashboard me Enquiry Cards, Sab text Standard English me

## Pass Criteria
Test 1, 2, 3, 4, 5 Pass hone chahiye - Critical.
