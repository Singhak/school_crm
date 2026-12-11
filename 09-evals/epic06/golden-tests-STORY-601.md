# Golden Tests - STORY-601 - Dashboard
## Epic 06 - Dashboard

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Students 100, Present Today 90, Fees Today 5000, Teachers 10, Present 9

## Test 1 - Stats Cards Correct, Not Hardcoded
Steps: Dashboard kholo, Stats check karo, DB me ek naya Student add karo, Dashboard reload karo
Expected: Total Students 100 -> 101 ho jaye, Hardcoded nahi hai

## Test 2 - Recent Lists Show 5
Steps: Recent Admissions, Recent Fees, Recent Absent, Upcoming Exams check karo
Expected: Har List me max 5 entries hon, Date-wise latest hon

## Test 3 - Charts Show Last 7 Days
Steps: Charts check karo
Expected: Fees Chart Last 7 Days ka data dikhe, Attendance Chart Last 7 Days ka dikhe

## Test 4 - Date Filter Works
Steps: Filter Today -> Last 7 Days -> Last 30 Days badlo
Expected: Stats update hon

## Test 5 - Card Click Goes To Page
Steps: Present Today Card par click karo
Expected: Attendance Page khule

## Test 6 - Empty State
Steps: Aisa Date select karo jisme koi data nahi
Expected: Icon + "Abhi koi data nahi hai" dikhe

## Test 7 - UI Premium
Expected: Sidebar 260px, Stats Cards with Icons, Charts readable, Card Radius 16px

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3 Pass hone chahiye - Critical.
