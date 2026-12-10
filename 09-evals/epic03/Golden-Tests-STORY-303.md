# Golden Tests - STORY-303 - Absent Notification
## Epic 03 - Attendance

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Today: Student A Absent, Student B Present, Student C Absent

## Test 1 - Absent List Only Absent
Steps: Absent List kholo, Today select karo
Expected: Student A + C dikhe, Student B NAHI dikhe

## Test 2 - Single Alert Creates DB Entry
Steps: Student A ko Alert bhejo
Expected: Success "Alert bhej diya", Button Disable, AttendanceReminder me Entry bane, Message Template sahi ho

## Test 3 - Duplicate Same Day Blocked
Steps: Student A ko dobara Alert bhejo
Expected: Error "Aaj Alert pehle hi bheja gaya hai", DB me doosri Entry nahi banni chahiye

## Test 4 - Bulk Max 50
Steps: Bulk Alert dabao
Expected: Max 50 Alert jayein, Har Absent ko 1 jaye, Present ko nahi jaye

## Test 5 - Present Ko Alert Blocked
Steps: Student B (Present) ko Alert bhejne ki koshish karo API se
Expected: Error, DB me Entry nahi banni chahiye

## Test 6 - UI Premium
Expected: Sidebar 260px, Stats Cards, Icon, Empty State Icon + Button

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 5 Pass hone chahiye - Critical.
