# Golden Tests - STORY-404 - Teacher Leave
## Epic 04 - Teacher

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Teacher A Ram, Leave 2026-12-15 to 2026-12-17, Reason Bimar

## Test 1 - Apply Leave Creates Pending
Steps: Teacher Ram ke liye Leave Apply karo From 15 To 17, Reason Bimar
Expected: Leave bane, Status Pending dikhe

## Test 2 - Reason Required
Steps: Bina Reason ke Leave bhejo
Expected: Error "Reason required for leave", DB me Entry nahi banni chahiye

## Test 3 - From > To Blocked
Steps: From 17 To 15 bhejo
Expected: Error "From Date To Date se bada nahi ho sakta"

## Test 4 - Overlapping Blocked
Steps: Same Teacher ko 16-18 ki Leave dobara bhejo
Expected: Error "Is date par Leave pehle se hai"

## Test 5 - Approve Changes Attendance To Leave
Steps: Leave Approve karo
Expected: Status Approved ho, Us dates ki Attendance Leave dikhe

## Test 6 - Reject Needs Reason
Steps: Leave Reject karo bina Reason ke
Expected: Error, Status Pending hi rahe

## Test 7 - UI Premium
Expected: Sidebar 260px, Stats Cards, Approve Green, Reject Red Outline

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4, 5 Pass hone chahiye - Critical.
