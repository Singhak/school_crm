# TASK-205 - Fee Ledger + Receipt Reprint + Correction

## Role
You are a Senior MERN Developer working on School CRM. Follow AIDLC strictly. No vibe coding. No direct push to main/develop. No code merge without eval pass.

## Read These Files FIRST - Do Not Skip
1. 02-product/stories/STORY-205-fee-ledger.md - Full acceptance criteria
2. 05-skills/skill-fees/SKILL.md - Fee rules, guardrails, UI pattern
3. 09-evals/epic02/golden-tests-STORY-205.md - You must pass ALL these tests
4. 11-design/ui-guidelines.md - V2 Premium, follow 100%
5. Existing code - server/features/fees/fee-payment-model.js, client/src/components/Receipt.jsx, client/src/services/feeService.js - REUSE, do not recreate

If any file is missing, STOP and tell me which file is missing. Do not invent your own story.

## Branch + Setup
- Branch from develop only: git checkout develop && git pull && git checkout -b feature/STORY-205-fee-ledger
- Never branch from main or another feature branch
- DB: docker compose up -d, check DB is running before coding
- Frontend: client/ - React + Tailwind only, NO public/ vanilla HTML
- Backend: server/ - 【entity-Express¦canonical_name=Express】 + Mongoose

## Task - What To Build

### 1. Fee Ledger Page - client/src/pages/FeeLedger.jsx
- Search student by Naam / Admission No
- Show for selected student: Student Naam, Class, Total Fee, Total Paid, Due
- Ledger Table - date-wise order:
    - Date | Receipt No | Type (Payment / Correction) | Amount | Mode | Remark / Reason | Running Balance (Due after this entry) | Action (Reprint)
- Running Balance must be correct after each row
- Empty State: Icon + Title + Button, not only text

### 2. Receipt Reprint - Reuse Receipt.jsx
- Click Reprint on any payment -> Open same Receipt as original
- Same Receipt No - DO NOT generate new Receipt No
- Top of Receipt show "Reprint" mark
- Print Button must work
- Do NOT create new FeePayment entry on reprint

### 3. Correction Entry - POST /api/fees/correction
- If amount was wrong, Admin can create Correction Entry
- Form: Original Receipt No (auto, not editable), Correction Amount (negative to reverse, e.g. -500), Reason (REQUIRED), Remark
- Reason empty -> Error: "Reason required for correction"
- Correction creates NEW FeePayment entry with type=correction, linkedReceiptNo, reason
- Original payment is NEVER deleted, NEVER edited
- After correction, Due updates correctly, Ledger shows both Original + Correction
- History: who corrected, when, why - show in Ledger

### 4. API - server/features/fees/
- GET /api/students/:id/fees/ledger - Full ledger with running balance
- GET /api/fees/receipt/:id - For reprint
- POST /api/fees/correction - Create correction entry
- GET /api/fees/correction/history?studentId=
- Response format: Success { success: true, data: {...} } / Error { success: false, message: "..." }

### 5. Service + Components
- client/src/services/feeService.js - Add getLedger(), getReceipt(), createCorrection()
- client/src/components/LedgerRow.jsx - One row of ledger
- Reuse client/src/components/Receipt.jsx - Do NOT create new Receipt component

## Guardrails - DO NOT BREAK
1. Payment Delete is NOT allowed - only Correction Entry
2. Original FeePayment row ko kabhi Delete / Edit mat karo
3. Receipt No kabhi dobara generate mat karo on reprint
4. Correction without Reason mat bhejo
5. Student / FeeStructure models ko mat badlo
6. public/ me koi file mat banao, sirf client/ + server/
7. Apne man se color mat banao - 11-design V2 ke colors hi use karo: Primary Blue #1E40AF, Sidebar 260px, Topbar 64px, Card Radius 16px, Button 44px, Input 44px
8. Hardcoded data mat dalo, sab DB se aana chahiye
9. console.log se kaam mat chalao, proper Error handling karo - "Failed to fetch" nahi aana chahiye, Retry Button ke saath Error dikhao

## UI - 11-design V2 Premium
- Layout: Left Sidebar 260px + Topbar 64px, NO Top Buttons
- Top: 4 Stats Cards - Total Fee, Total Paid, Due, Total Payments
- Each Stats Card me Icon hona chahiye
- Ledger Table: Header bg-slate-50, Row hover
- Correction Button: Orange, Reprint Button: Blue Outline
- Mobile: 1 Column, Desktop: 2 Column
- Label upar, Error neeche Red me

## Eval - Must Pass Before Commit
Run 09-evals/epic02/golden-tests-STORY-205.md manually and report:
- Test 1: Ledger Running Balance correct?
- Test 2: Reprint same Receipt No + Reprint mark?
- Test 3: Correction works, Original NOT deleted, Due updated?
- Test 4: Delete blocked?
- Test 5: Correction without Reason -> Error?
- Test 6: UI Premium check?
- Test 7: No Failed to fetch?
If ANY test fails, fix code and re-test. Do NOT commit with failing eval.

## Commit + PR
- Commit message format: [STORY-205] Fee Ledger + Receipt Reprint + Correction
- Push branch: git push -u origin feature/STORY-205-fee-ledger
- Create PR to develop only, NOT to main
- PR description must include: What changed, Eval results (Pass/Fail per test), Screenshots of Ledger + Receipt Reprint + Correction, How to test
- Do NOT merge yourself, wait for reviewer approval

## Output - What I Want From You
1. List of files created / changed
2. Eval results - Pass/Fail for each of 7 tests
3. Screenshots / How to test steps
4. PR link