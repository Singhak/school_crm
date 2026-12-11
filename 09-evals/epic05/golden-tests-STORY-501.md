# Golden Tests - STORY-501 - Exam Setup
## Epic 05 - Exam

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Exam Unit Test, Class 1, Year 2026-27, Subjects Maths 100, Hindi 100

## Test 1 - Create Exam Saves
Steps: Exam Create - Naam Unit Test, Class 1, Year 2026-27, Subjects Maths 100 + Hindi 100 -> Save
Expected: Exam bane, List me dikhe, Status Draft ho

## Test 2 - Duplicate Exam Blocked
Steps: Same Naam + Class + Year dobara banao
Expected: Error "Ye Exam pehle se hai", DB me doosri Entry nahi banni chahiye

## Test 3 - Total Marks Validation
Steps: Subject Total Marks 0 ya -10 dalo
Expected: Error "Total Marks 0 se zyada hona chahiye"

## Test 4 - Edit Draft Allowed, Published Not Allowed
Steps: Draft Exam Edit karo, phir Exam ko Published karo, phir Edit karne ki koshish karo
Expected: Draft Edit ho jaye, Published Edit par Error "Published Exam Edit nahi kar sakte"

## Test 5 - Filter Works
Steps: Class 1 filter karo, Search me Unit likho
Expected: Sirf Unit Test dikhe

## Test 6 - UI Premium
Expected: Sidebar 260px, Stats Cards, Card Radius 16px, Empty State Icon + Button

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4 Pass hone chahiye - Critical.
