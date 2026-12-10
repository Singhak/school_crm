# Golden Tests - STORY-305 - Attendance Correction + Audit
## Epic 03 - Attendance

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Student A, Date 2026-12-10, Original Status Absent, Correction to Present, Reason "Galat mark ho gaya"

## Test 1 - Ledger Shows Original + Correction
Steps: Student A ka Ledger kholo
Expected: Original Absent + Correction Present dono dikhe, Order date-wise ho

## Test 2 - Correction Updates Report
Steps: Correction ke baad Report check karo
Expected: % update ho jaye, Absent se Present hone par % badhe

## Test 3 - Delete Blocked
Steps: Attendance delete karne ki koshish karo API se
Expected: Error / Not Allowed, Attendance delete nahi honi chahiye

## Test 4 - Correction Without Reason Blocked
Steps: Bina Reason ke Correction bhejo
Expected: Error "Reason required for correction", DB me Entry nahi banni chahiye

## Test 5 - Original Never Edited
Steps: Correction ke baad Original Entry check karo
Expected: Original Entry same rahe, usme change nahi hua

## Test 6 - UI Premium
Expected: Sidebar 260px, Stats Cards, Ledger Table Header bg-slate-50, Correction Button Orange

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4, 5 Pass hone chahiye - Critical.
