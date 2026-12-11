# Golden Tests - STORY-602 - Notice Board
## Epic 06 - Dashboard

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Notice 1 - Holiday, Class All, Important. Notice 2 - Exam, Class 1, Normal

## Test 1 - Create Notice Saves
Steps: Notice Create - Title Holiday, Message School band rahega, Class All, Priority Important -> Save
Expected: Notice bane, List me dikhe

## Test 2 - Title / Message Required
Steps: Bina Title ke Notice bhejo
Expected: Error "Title / Message required hai", DB me Entry nahi banni chahiye

## Test 3 - Important On Top + Red Border
Steps: Notice List check karo
Expected: Important Notice sabse upar dikhe, Red Border + Important Badge ho

## Test 4 - Filter Works
Steps: Class 1 filter karo
Expected: Sirf Class 1 + All wale Notice dikhen

## Test 5 - Inactive Works, Delete Blocked
Steps: Notice ko Inactive karo, phir Delete karne ki koshish karo
Expected: Inactive ho jaye, Delete par Error / Not Allowed

## Test 6 - UI Premium
Expected: Sidebar 260px, Stats Cards, Notice Card Radius 16px, Empty State Icon + Button

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 5 Pass hone chahiye - Critical.
