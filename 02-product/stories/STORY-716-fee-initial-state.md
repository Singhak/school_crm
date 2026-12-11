# STORY-716 - Fee Collection Initial State - P1
## Epic 02 - Audit: Before student selected, screen shows Rs 0 total/paid/due while listing 5 students

### As a
Accountant

### I Want
To see instruction when no student is selected, not Rs 0 that looks real.

### So That
Owner ko ye na lage ki sabka Fees 0 hai.

## Acceptance Criteria
1. Page kholo, Student select nahi kiya -> "Select a student to view fees" dikhe, Totals me `--` dikhe, Rs 0 nahi dikhe
2. Aarav select karo -> Total 12000, Paid 8000, Due 4000 dikhe, History me 1 Payment dikhe
3. Ananya select karo -> Total 12000, Paid 12000, Due 0 dikhe - Ye Rs 0 real hai, isliye dikhega
4. Loading hai toh "Loading..." dikhao, No Data hai toh "No fees record found" dikhao, Rs 0 ko Default mat dikhao

## Files
- client/src/pages/FeeCollection.jsx - Initial state fees = null rakho, 0 mat rakho, Placeholder dikhao

## API
- No new API, Frontend only
