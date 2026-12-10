# Golden Tests - STORY-402 - Assign + Timetable
## Epic 04 - Teacher

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Teacher A Ram Maths, Teacher B Shyam Hindi, Class 1, Monday Period 1

## Test 1 - Assign Saves
Steps: Teacher Ram, Class 1, Subject Maths, Day Monday, Period 1 assign karo
Expected: Assign bane, Timetable me dikhe

## Test 2 - Overlapping Teacher Blocked
Steps: Same Teacher Ram, Same Day Monday, Same Period 1, Class 2 assign karo
Expected: Error "Is Time par Teacher pehle se assign hai"

## Test 3 - Overlapping Class Period Blocked
Steps: Class 1, Monday Period 1, Teacher Shyam Hindi assign karo
Expected: Error "Is Class ke is Period me Teacher pehle se hai"

## Test 4 - Timetable Filter Works
Steps: Timetable me Class 1 + Monday filter karo
Expected: Sirf Class 1 Monday ke Assign dikhe

## Test 5 - Inactive Teacher Assign Blocked
Steps: Inactive Teacher ko Assign karo
Expected: Error "Inactive Teacher ko Assign nahi kar sakte"

## Test 6 - Assign Delete Allowed
Steps: Assign Delete karo
Expected: Assign delete ho jaye, Teacher delete nahi hua, Teacher List me abhi bhi dikhe

## Test 7 - UI Premium
Expected: Sidebar 260px, Stats Cards, Timetable Table Header bg-slate-50

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 5 Pass hone chahiye - Critical.
