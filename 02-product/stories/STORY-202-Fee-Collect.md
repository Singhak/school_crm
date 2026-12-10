# STORY-202 - Fee Collection + Receipt
## Epic 02 - Fees

### As a
School Admin / Accountant

### I Want
To collect fee from a student, generate a receipt, and update due automatically.

### So That
- Parent gets proof of payment
- Due is always correct
- No over-collection happens

## Acceptance Criteria
1. Search student by Naam / Admission No, see Detail: Naam, Class, Total Fee, Paid, Due
2. Collect form: Amount Input, Payment Mode - Cash / UPI / Card, Remark, Collect Button
3. Amount must be > 0 and <= Due, else Error: "Due se zyada Fee nahi le sakte"
4. On collect: FeePayment entry created, Receipt No auto-generated Unique - REC-2026-0001 format, User does not type Receipt No
5. Receipt shows: School Naam, Student Naam, Class, Receipt No, Date, Amount, Payment Mode, Signature area, Print Button
6. Payment History shows all payments for that student
7. After collect, Due reduces immediately

## Out of Scope
- Fee Structure setup - STORY-201
- Due reminder - STORY-203
- Refund / Correction - STORY-205

## Data Model
- New: FeePayment - studentId, feeStructureId, amountPaid, paymentMode, receiptNo, paymentDate, remark, collectedBy
- Uses FeeStructure from 201, do NOT modify FeeStructure / Student models
- Migration: server/migrations/005-create-fee-payment.js

## UI
- File: client/src/pages/FeeCollect.jsx
- Component: client/src/components/Receipt.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium
- Service: client/src/services/feeService.js

## API
- GET /api/students/:id/fees - Total, Paid, Due
- POST /api/fees/collect
- GET /api/fees/receipt/:id
- GET /api/fees/payments?studentId=
