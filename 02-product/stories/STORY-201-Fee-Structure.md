# STORY-201 - Fee Structure Setup
## Epic 02 - Fees

### As a
School Admin

### I Want
To set class-wise fee structure for an academic year, so that fee collection uses the same structure for all students.

### So That
- Every class has a fixed fee
- Total is auto-calculated, no manual mistake
- Fee collection does not need to ask amount every time

## Acceptance Criteria
1. Admin can create Fee Structure: Class, Academic Year, Fee Items - Tuition, Admission, Exam, Transport, Annual
2. Each Fee Item has Name, Amount (>0), Type - monthly / yearly / one-time
3. Total Amount is auto-calculated as sum of items, user does not type total
4. Admin can list structures by Class + Year, view detail, edit structure
5. Editing structure does not change old payments, only future collections use new structure
6. Duplicate structure for same Class + Year is not allowed

## Out of Scope
- Fee collection - STORY-202
- Due reminder - STORY-203
- Reports - STORY-204

## Data Model
- New: FeeStructure - className, academicYear, feeItems [{name, amount, type}], totalAmount, isActive
- Do NOT modify Student / Admission models
- Migration: server/migrations/004-create-fee-structure.js

## UI
- File: client/src/pages/FeeStructure.jsx
- Component: client/src/components/FeeStructureCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium - Sidebar + Stats Cards
- Page shows: Class Select, Year Select, Fee Items List, Add Item Button, Total Auto

## API
- POST /api/fees/structure
- GET /api/fees/structure?class=&year=
- GET /api/fees/structure/:id
- PUT /api/fees/structure/:id
