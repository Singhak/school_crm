# Golden Tests - STORY-503 - Result + Report Card
## Epic 05 - Exam

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Student A: Maths 80/100, Hindi 70/100, Total 150/200 = 75% Grade B+ Pass. Student B: Maths 30/100, Hindi 80/100 = Fail (Maths <40)

## Test 1 - Total / % / Grade Correct
Steps: Result Page kholo, Exam Unit Test select karo
Expected: Student A Total 150, % 75%, Grade B+, Pass dikhe

## Test 2 - Fail Rule Correct
Steps: Student B ka Result check karo
Expected: Student B Fail dikhe, kyunki Maths 30 <40, chahe Total achha ho

## Test 3 - Rank Correct
Steps: Student A 75%, Student C 90%, Student B 55% - Rank check karo
Expected: C Rank 1, A Rank 2, B Rank 3, Same % par same Rank

## Test 4 - Report Card Shows Correct Data
Steps: Student A ka Report Card kholo
Expected: Naam, Class, Exam, Subject Table, Total, %, Grade, Print Button dikhe

## Test 5 - Fail Highlight
Steps: Result List check karo
Expected: Fail wali Row Red me highlight ho

## Test 6 - Empty Marks Shows Empty State
Steps: Aisa Exam kholo jisme Marks nahi dale
Expected: Icon + "Marks abhi nahi dale gaye" dikhe

## Test 7 - UI Premium
Expected: Sidebar 260px, Stats Cards, Report Card Print layout sahi ho

## Test 8 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4 Pass hone chahiye - Critical.
