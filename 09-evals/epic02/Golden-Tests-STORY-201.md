# Golden Tests - STORY-201 - Fee Structure
## Epic 02 - Fees

## Test Setup
- Docker DB running, server http://localhost:5000, client http://localhost:5173
- Test Data: Class 1, Year 2026-27, Items: Tuition 1000, Exam 500

## Test 1 - Create Fee Structure
Steps: FeeStructure Page -> Class 1, Year 2026-27, Items Tuition 1000 + Exam 500 -> Save
Expected: Structure created, Total shows 1500 auto, List me dikhe

## Test 2 - Total Auto Calculate
Steps: Add Item Transport 300
Expected: Total becomes 1800, User ne Total nahi bhara

## Test 3 - Duplicate Not Allowed
Steps: Same Class 1 + Year 2026-27 dobara banao
Expected: Error "Fee Structure already exists for this Class + Year"

## Test 4 - Amount Validation
Steps: Item Amount 0 ya -100 dalo
Expected: Error "Amount 0 se zyada hona chahiye"

## Test 5 - Edit Does Not Change Old Payments
Steps: Structure edit karo, Total badlo, purani Payment check karo
Expected: Purani Payment ka Amount same rahe, nayi Collection naye Total se ho

## Test 6 - UI Premium Check
Expected: Sidebar 260px, Stats Cards upar, Input me Icon, Card Radius 16px, Mobile 1 Column, Desktop 2 Column

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4 Pass hone chahiye, baaki bhi Pass hone chahiye tabhi PR Merge.
