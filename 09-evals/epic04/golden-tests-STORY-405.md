# Golden Tests - STORY-405 - Teacher Correction + Report
## Epic 04 - Teacher

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Teacher A Ram, Date 2026-12-10, Original Absent, Correction to Present, Reason "Galat mark ho gaya"

## Test 1 - Report Cards Correct
Steps: Report Page kholo, Today select karo
Expected: Total Teachers, Present Today, Absent Today, On Leave Today sahi dikhe

## Test 2 - Ledger Shows Original + Correction
Steps: Teacher A ka Ledger kholo
Expected: Original Absent + Correction Present dono dikhe

## Test 3 - Correction Updates Report
Steps: Correction ke baad Report check karo
Expected: Present count badhe, Absent count ghate

## Test 4 - Delete Blocked
Steps: Teacher delete karne ki koshish karo API se
Expected: Error / Not Allowed, Teacher delete nahi honi chahiye

## Test 5 - Correction Without Reason Blocked
Steps: Bina Reason ke Correction bhejo
Expected: Error "Reason required for correction", DB me Entry nahi banni chahiye

## Test 6 - Original Never Edited
Steps: Correction ke baad Original Entry check karo
Expected: Original Entry same rahe

## Test 7 - UI Premium
Expected: Sidebar 260px, Stats Cards, Ledger Table Header bg-slate-50, Correction Button Orange

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4, 5, 6 Pass hone chahiye - Critical.
