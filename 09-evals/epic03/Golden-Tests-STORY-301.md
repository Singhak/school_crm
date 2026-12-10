# Golden Tests - STORY-301 - Mark Daily Attendance
## Epic 03 - Attendance

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Class 1, Students A, B, C, Date Today

## Test 1 - Mark Attendance Saves All
Steps: Class 1 + Today select karo, A Present, B Absent, C Late mark karo, Save dabao
Expected: 3 Entries DB me bane, Success "Attendance save ho gayi"

## Test 2 - Duplicate Blocked
Steps: Same Class + Same Date dobara mark karo
Expected: Error "Is Class ki Attendance aaj ho chuki hai", DB me doosri Entry nahi banni chahiye

## Test 3 - Future Date Blocked
Steps: Kal ki Date select karke mark karo
Expected: Error "Future date par Attendance nahi mark kar sakte"

## Test 4 - All Present Default
Steps: Class kholo, bina kuch badle list dekho
Expected: Sab Present selected hon

## Test 5 - Empty Class Shows Empty State
Steps: Aisi Class kholo jisme koi Student nahi
Expected: Icon + "Is Class me koi Student nahi hai" dikhe, khaali page nahi

## Test 6 - UI Premium Check
Expected: Sidebar 260px, Stats Cards, P/A/Late Buttons alag color, Card Radius 16px, Mobile 1 Column

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3 Pass hone chahiye - Critical. Baaki bhi Pass hone chahiye.
