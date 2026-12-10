# Golden Tests - STORY-302 - Attendance Report
## Epic 03 - Attendance

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Student A: 20 days, 18 Present, 2 Absent = 90%. Student B: 20 days, 10 Present, 10 Absent = 50%

## Test 1 - Summary Cards Correct
Steps: Report Page kholo, Current Month select karo
Expected: Total Students, Present Today, Absent Today, Avg % sahi dikhe

## Test 2 - Student-wise % Correct
Steps: Student-wise Table check karo
Expected: Student A 90%, Student B 50% dikhe, Calculation Present/Total*100 se ho

## Test 3 - Low Attendance Highlight
Steps: Student B ki Row check karo
Expected: % < 75% wali Row Red me highlight ho

## Test 4 - Class Filter Works
Steps: Class 1 filter karo
Expected: Sirf Class 1 ke Students dikhe

## Test 5 - Month Filter Works
Steps: Pichhla Month select karo jisme koi Attendance nahi
Expected: Total 0, Empty State Icon + Button dikhe

## Test 6 - No New Model
Steps: Code check karo
Expected: Koi naya Model nahi bana, Report Attendance + Leave se bani hai

## Test 7 - UI Premium
Expected: Sidebar 260px, Stats Cards, Table Header bg-slate-50, Card Radius 16px

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3 Pass hone chahiye - Critical.
