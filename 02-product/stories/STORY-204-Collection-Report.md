# STORY-204 - Collection Report + Dashboard
## Epic 02 - Fees

### As a
School Admin / Principal

### I Want
To see how much fee was collected today, this month, class-wise and mode-wise, so I can track collection without asking accountant.

### So That
- Daily collection is visible
- Class-wise pending is visible
- Cash vs UPI split is visible

## Acceptance Criteria
1. Summary Cards: Total Collection (selected range), Total Due, Paid Students Count, Due Students Count
2. Date Filter: From / To, default Today
3. Daily Collection List: Date, Student, Amount, Mode, Receipt No
4. Class-wise Table: Each Class - Total Fee, Collected, Due
5. Mode-wise Table: Cash total, UPI total, Card total
6. Class-wise Total sum must match Total Collection
7. No new model, report is calculated from FeePayment + FeeStructure

## Out of Scope
- Fee collection itself - STORY-202
- Due reminder - STORY-203
- Export to Excel - future, not MVP

## Data Model
- No new model
- Calculate from FeePayment + FeeStructure
- Do NOT modify Student / FeeStructure / FeePayment models

## UI
- File: client/src/pages/FeeReport.jsx
- Component: client/src/components/ReportCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium - Sidebar + Stats Cards
- Service: client/src/services/feeService.js

## API
- GET /api/fees/report/summary?from=&to=
- GET /api/fees/report/daily?date=
- GET /api/fees/report/class-wise
- GET /api/fees/report/mode-wise
