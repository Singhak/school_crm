# Golden Tests - STORY-605 - Correction + Notification
## Epic 06 - Dashboard

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Notice Holiday, Homework Maths Homework 1, Student A

## Test 1 - Correction Works, Original Not Deleted
Steps: Notice Holiday ka Message Correction karo - New Message "School 10 baje khulega", Reason "Galat time likha tha"
Expected: Ledger me Original + Correction dono dikhen, List me Corrected version dikhe

## Test 2 - Correction Without Reason Blocked
Steps: Bina Reason ke Correction bhejo
Expected: Error "Reason required for correction", DB me Entry nahi banni chahiye

## Test 3 - Delete Blocked
Steps: Notice / Homework Delete karne ki koshish karo API se
Expected: Error / Not Allowed, Delete nahi hona chahiye

## Test 4 - Single Notification Creates DB Entry
Steps: Notice Holiday ka Notification Student A ko bhejo
Expected: Success, Button Disable, Notification me Entry bane, Message Template sahi ho

## Test 5 - Duplicate Notification Blocked
Steps: Same Notice Same Student dobara Notify bhejo
Expected: Error "Notification pehle hi bheja gaya hai", DB me doosri Entry nahi banni chahiye

## Test 6 - Bulk Max 50
Steps: Bulk Notify dabao
Expected: Max 50 Notify jayein

## Test 7 - UI Premium
Expected: Sidebar 260px, Stats Cards, Correction Button Orange, Notify Button Blue

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4, 5 Pass hone chahiye - Critical.
