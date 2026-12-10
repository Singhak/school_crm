# Golden Tests - STORY-202 - Fee Collection + Receipt
## Epic 02 - Fees

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Student A Class 1, Total Fee 5000, Paid 3000, Due 2000. Student B Due 0.

## Test 1 - Fee Detail Shows Correct Due
Steps: Student A search karo, Fee Detail kholo
Expected: Total 5000, Paid 3000, Due 2000 dikhe

## Test 2 - Collect Fee Reduces Due
Steps: Student A se 1000 Cash collect karo
Expected: Due 1000 ho jaye, Payment History me Entry aaye, Receipt No REC-2026-XXXX aaye

## Test 3 - Over Collection Blocked
Steps: Student A (Due 1000) se 2000 lene ki koshish karo
Expected: Error "Due se zyada Fee nahi le sakte", DB me Entry nahi banni chahiye

## Test 4 - Receipt No Unique + Auto
Steps: Do Payment karo, Receipt No check karo
Expected: Dono Receipt No alag hon, User ne Receipt No nahi bhara

## Test 5 - Receipt Shows Correct Data
Steps: Receipt kholo
Expected: School Naam, Student Naam, Class, Receipt No, Date, Amount, Payment Mode, Print Button dikhe

## Test 6 - Zero / Negative Amount Blocked
Steps: Amount 0 ya -500 dalo
Expected: Error, Payment nahi honi chahiye

## Test 7 - UI Premium Check
Expected: Sidebar 260px, Stats Cards, Input Icon, Card Radius 16px, Mobile 1 Column, Desktop 2 Column

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4 Pass hone chahiye - Critical. Baaki bhi Pass hone chahiye.
