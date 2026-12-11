# Golden Tests - STORY-504 - Result Publish + Notification
## Epic 05 - Exam

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Exam Unit Test, Student A Result 75% B+, Student B Fail

## Test 1 - Publish Works
Steps: Result Page par Publish Button dabao, Confirm karo
Expected: Exam Status Draft -> Published, Button Disable + "Published" dikhe

## Test 2 - Duplicate Publish Blocked
Steps: Dobara Publish dabao
Expected: Error "Result pehle se Published hai"

## Test 3 - Single Notify Creates DB Entry
Steps: Student A ko Notify bhejo
Expected: Success, Button Disable, ResultNotification me Entry bane, Message me Total / % / Grade sahi ho

## Test 4 - Duplicate Notify Blocked
Steps: Student A ko dobara Notify bhejo
Expected: Error "Is Exam ka Notification pehle hi bheja gaya hai", DB me doosri Entry nahi banni chahiye

## Test 5 - Bulk Max 50
Steps: Bulk Notify dabao
Expected: Max 50 Notify jayein, Har Student ko 1 jaye

## Test 6 - UI Premium
Expected: Sidebar 260px, Stats Cards, Publish Button Green, Notify Button Blue

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4 Pass hone chahiye - Critical.
