# Golden Tests - STORY-403 - Teacher Attendance
## Epic 04 - Teacher

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Teacher A Ram Active, Teacher B Shyam Active, Teacher C Inactive, Date Today

## Test 1 - Mark Attendance Saves All
Steps: Today select karo, Ram Present, Shyam Absent mark karo, Save dabao
Expected: 2 Entries DB me bane, Success "Teacher Attendance save ho gayi"

## Test 2 - Inactive NOT Show
Steps: Teacher List check karo Attendance Page par
Expected: Teacher C Inactive NAHI dikhna chahiye

## Test 3 - Duplicate Blocked
Steps: Same Date dobara mark karo
Expected: Error "Aaj ki Teacher Attendance ho chuki hai", DB me doosri Entry nahi banni chahiye

## Test 4 - Future Date Blocked
Steps: Kal ki Date select karke mark karo
Expected: Error "Future date par Attendance nahi mark kar sakte"

## Test 5 - All Present Default
Steps: Attendance Page kholo
Expected: Sab Present selected hon

## Test 6 - UI Premium
Expected: Sidebar 260px, Stats Cards, P Green, A Red, Late Orange

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4 Pass hone chahiye - Critical.
