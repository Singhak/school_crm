# Golden Tests - STORY-401 - Teacher Profile
## Epic 04 - Teacher

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Teacher A - Ram, Mobile 9876543210, Maths, B.Ed

## Test 1 - Add Teacher Saves
Steps: Teacher Add Form - Naam Ram, Mobile 9876543210, Subjects Maths, Qualification B.Ed -> Save
Expected: Teacher bane, List me dikhe, Status Active ho

## Test 2 - Duplicate Mobile Blocked
Steps: Same Mobile 9876543210 dobara Add karo
Expected: Error "Is Mobile par Teacher pehle se hai", DB me doosri Entry nahi banni chahiye

## Test 3 - Mobile 10 Digit Validation
Steps: Mobile 12345 dalo
Expected: Error "Mobile 10 digit ka hona chahiye"

## Test 4 - Search + Filter Works
Steps: Search me Ram likho, Subject Filter Maths select karo
Expected: Sirf Teacher A dikhe

## Test 5 - Edit Does Not Change Mobile
Steps: Teacher Edit kholo, Mobile change karne ki koshish karo
Expected: Mobile field Disabled ho, Naam / Subjects change ho sakte hain

## Test 6 - Inactive Works, Delete Blocked
Steps: Teacher ko Inactive karo, phir Delete karne ki koshish karo
Expected: Inactive ho jaye, Delete par Error / Not Allowed

## Test 7 - UI Premium
Expected: Sidebar 260px, Stats Cards, Card Radius 16px, Empty State Icon + Button

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 6 Pass hone chahiye - Critical.
