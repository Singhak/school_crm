# Golden Tests - STORY-204 - Collection Report
## Epic 02 - Fees

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Today: Student A 1000 Cash, Student B 2000 UPI. Class 1 Total Collection 3000.

## Test 1 - Summary Cards Correct
Steps: Report Page kholo, Date Filter Today select karo
Expected: Total Collection 3000, Paid Students 2, Due Students sahi dikhe

## Test 2 - Class-wise Sum Matches Total
Steps: Class-wise Table check karo
Expected: Class 1 Collected 3000, Sab Class ka Sum = Total Collection

## Test 3 - Mode-wise Split Correct
Steps: Mode-wise Table check karo
Expected: Cash 1000, UPI 2000, Card 0

## Test 4 - Date Filter Works
Steps: From / To badlo, kal ki date select karo jahan koi Payment nahi hai
Expected: Total Collection 0 dikhe, List khaali ho, Empty State me Icon + Button dikhe

## Test 5 - Daily List Shows Receipts
Steps: Daily List kholo
Expected: Har Row me Date, Student, Amount, Mode, Receipt No dikhe

## Test 6 - No New Model Created
Steps: Code check karo
Expected: Koi naya Model nahi bana, Report FeePayment + FeeStructure se bani hai

## Test 7 - UI Premium Check
Expected: Sidebar 260px, Stats Cards upar, Table Header bg-slate-50, Card Radius 16px

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3 Pass hone chahiye - Critical. Baaki bhi Pass hone chahiye.
