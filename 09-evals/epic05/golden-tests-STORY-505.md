# Golden Tests - STORY-505 - Marks Correction + Analysis
## Epic 05 - Exam

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Student A Maths Original 80, Correction to 90, Reason "Galat entry", Exam Unit Test

## Test 1 - Analysis Cards Correct
Steps: Analysis Page kholo, Exam Unit Test select karo
Expected: Class Avg %, Subject Avg, Top 5, Fail Count sahi dikhe

## Test 2 - Correction Works, Original Not Deleted
Steps: Student A Maths 80 -> 90 Correction karo, Reason "Galat entry"
Expected: Ledger me Original 80 + Correction 90 dono dikhe, Result % update ho jaye

## Test 3 - Delete Blocked
Steps: Marks delete karne ki koshish karo API se
Expected: Error / Not Allowed, Marks delete nahi honi chahiye

## Test 4 - Correction Without Reason Blocked
Steps: Bina Reason ke Correction bhejo
Expected: Error "Reason required for correction", DB me Entry nahi banni chahiye

## Test 5 - Correction Out Of Range Blocked
Steps: New Marks 150 dalo (Total 100 hai)
Expected: Error, Entry nahi banni chahiye

## Test 6 - Top 5 Correct
Steps: Top 5 check karo
Expected: % ke hisab se Top 5 sahi order me hon

## Test 7 - UI Premium
Expected: Sidebar 260px, Stats Cards, Ledger Table Header bg-slate-50, Correction Button Orange

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4, 5 Pass hone chahiye - Critical.
