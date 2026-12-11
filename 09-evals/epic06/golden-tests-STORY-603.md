# Golden Tests - STORY-603 - Homework Assign
## Epic 06 - Dashboard

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Homework Maths, Class 1, Due Tomorrow, Title "Maths Homework 1"

## Test 1 - Assign Homework Saves
Steps: Homework Assign - Class 1, Subject Maths, Title Maths Homework 1, Description 10 Questions, Due Tomorrow -> Save
Expected: Homework bane, List me dikhe

## Test 2 - Due Date Past Blocked
Steps: Due Date Kal (Past) rakho
Expected: Error "Due Date aaj se aage honi chahiye", DB me Entry nahi banni chahiye

## Test 3 - Title / Description Required
Steps: Bina Title ke Homework bhejo
Expected: Error "Title / Description required hai"

## Test 4 - Overdue Badge
Steps: Aisa Homework banao jiska Due Date beet gaya (DB se date change karke test karo, UI se Past nahi banega)
Expected: Overdue Badge Red me dikhe

## Test 5 - Filter Works
Steps: Class 1 + Subject Maths filter karo
Expected: Sirf wahi Homework dikhe

## Test 6 - Inactive Works, Delete Blocked
Steps: Homework ko Inactive karo, Delete ki koshish karo
Expected: Inactive ho jaye, Delete par Error

## Test 7 - UI Premium
Expected: Sidebar 260px, Stats Cards, Homework Card Radius 16px

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 6 Pass hone chahiye - Critical.
