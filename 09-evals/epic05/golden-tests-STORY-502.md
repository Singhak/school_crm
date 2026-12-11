# Golden Tests - STORY-502 - Marks Entry
## Epic 05 - Exam

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Exam Unit Test Class 1, Subjects Maths 100, Hindi 100, Student A

## Test 1 - Marks Entry Saves
Steps: Exam Unit Test + Class 1 select karo, Student A ke liye Maths 80, Hindi 70 dalo, Save dabao
Expected: 2 Entries DB me bane, Success "Marks save ho gaye"

## Test 2 - Out Of Range Blocked
Steps: Maths me 150 dalo (Total 100 hai)
Expected: Error "Marks 0 se Total Marks ke beech me hone chahiye", DB me Entry nahi banni chahiye

## Test 3 - Negative Blocked
Steps: Marks -10 dalo
Expected: Error, Entry nahi banni chahiye

## Test 4 - Duplicate Blocked
Steps: Same Exam + Same Student + Same Subject dobara Marks dalo
Expected: Error "Marks pehle se dale gaye hain"

## Test 5 - Published Exam Entry Blocked
Steps: Exam Publish karo, phir Marks dalne ki koshish karo
Expected: Error "Published Exam me Marks nahi dal sakte"

## Test 6 - UI Premium
Expected: Sidebar 260px, Stats Cards, Marks Input me Total dikhe, Card Radius 16px

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4, 5 Pass hone chahiye - Critical.
