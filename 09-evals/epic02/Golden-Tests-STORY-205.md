# Golden Tests - STORY-205 - Fee Ledger + Receipt Reprint + Correction
## Epic 02 - Fees

## Test Setup
- Docker DB, server http://localhost:5000, client http://localhost:5173
- Test Data: Student A Total 5000, Payment1 3000 (Receipt REC-001), Payment2 1000 (Receipt REC-002), Due 1000

## Test 1 - Ledger Shows Running Balance
Steps: Student A ka Ledger kholo
Expected: Payment1 ke baad Balance Due 2000, Payment2 ke baad Due 1000, Order date-wise ho, Total Fee 5000, Paid 4000, Due 1000

## Test 2 - Receipt Reprint Same Receipt No
Steps: Payment1 ki Receipt dobara kholo, Reprint dabao
Expected: Same Receipt No REC-001 aaye, Upar "Reprint" likha ho, Amount same ho, Naya Receipt No nahi bana

## Test 3 - Correction Entry Works, Delete Not Allowed
Steps: Payment2 galat thi, 1000 ki jagah 500 honi chahiye thi, Correction Entry banao -500, Reason "Wrong amount entered"
Expected: Ledger me Correction Entry dikhe, Due 1500 ho jaye, Original Payment2 Delete NAHI hui, Dono dikhni chahiye

## Test 4 - Delete Blocked
Steps: Payment delete karne ki koshish karo API se direct
Expected: Error / Not Allowed, Payment delete nahi honi chahiye

## Test 5 - Correction Without Reason Blocked
Steps: Correction bina Reason ke bhejo
Expected: Error "Reason required for correction"

## Test 6 - Ledger UI Premium
Expected: Sidebar 260px, Stats Cards, Ledger Table Header bg-slate-50, Receipt Reprint Button, Correction Button

## Test 7 - No Failed To Fetch
Steps: Page Reload karo
Expected: Failed to fetch nahi aana chahiye

## Pass Criteria
Test 1, 2, 3, 4 Pass hone chahiye - Critical. Baaki bhi Pass hone chahiye.
