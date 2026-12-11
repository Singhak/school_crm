# Golden Tests - STORY-604 - Homework Submit + Check
## Epic 06 - Dashboard

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Homework Maths Homework 1, Student A

## Test 1 - Submit Saves
Steps: Student A ke liye Homework Submit karo - Text "Ho gaya", Link optional
Expected: Submission bane, Status Submitted dikhe

## Test 2 - Duplicate Submit Blocked
Steps: Same Student Same Homework dobara Submit karo
Expected: Error "Homework pehle se Submit ho chuka hai", DB me doosri Entry nahi banni chahiye

## Test 3 - Submit Ke Baad Edit Blocked
Steps: Submit ke baad Edit karne ki koshish karo
Expected: Error "Submit ke baad Edit nahi kar sakte"

## Test 4 - Teacher Check Works
Steps: Teacher Submission ko Check karo - Remark "Good", Marks 9
Expected: Status Submitted -> Checked ho jaye, Remark + Marks dikhen

## Test 5 - Checked Ke Baad Submit Blocked
Steps: Checked Homework par dobara Submit karo
Expected: Error "Checked Homework par Submit nahi kar sakte"

## Test 6 - UI Premium
Expected: Sidebar 260px, Stats Cards, Submission Card Radius 16px, Check Button Green

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4, 5 Pass hone chahiye - Critical.
