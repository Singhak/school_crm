# STORY-205 - Fee Ledger + Receipt Reprint + Correction
## Epic 02 - Fees

### As a
School Admin

### I Want
To see full fee ledger for a student, reprint any old receipt, and correct a wrong payment entry without deleting it.

### So That
- Parent can ask for old receipt anytime
- Wrong entry does not corrupt history
- Audit is maintained

## Acceptance Criteria
1. Ledger Page: For a student, show all payments in date order, plus Total Fee, Total Paid, Due, Running Balance after each payment
2. Receipt Reprint: Click any payment -> same Receipt as original, with same Receipt No, plus "Reprint" mark, Print Button
3. Correction: If amount was wrong, Admin can create Correction Entry - Negative amount to reverse, with Reason, Original Receipt No linked, Correction needs Remark
4. Payment Delete is NOT allowed, only Correction Entry
5. Correction updates Due correctly, Ledger shows both original + correction
6. History shows who corrected, when, why

## Out of Scope
- Refund in cash - handled as Correction Entry, no separate refund flow
- Fee Structure change - STORY-201

## Data Model
- Uses FeePayment from 202, no new model needed, or FeeCorrection as part of FeePayment with type=correction, linkedReceiptNo, reason
- Do NOT modify Student / FeeStructure models, do NOT delete FeePayment rows
- Migration: server/migrations/007-add-fee-correction.js if new field needed

## UI
- File: client/src/pages/FeeLedger.jsx
- Component: client/src/components/LedgerRow.jsx, client/src/components/Receipt.jsx (reuse)
- Guideline: 11-design/ui-guidelines.md V2 Premium
- Service: client/src/services/feeService.js

## API
- GET /api/students/:id/fees/ledger - Full ledger with running balance
- GET /api/fees/receipt/:id - For reprint
- POST /api/fees/correction - Create correction entry
- GET /api/fees/correction/history?studentId=
