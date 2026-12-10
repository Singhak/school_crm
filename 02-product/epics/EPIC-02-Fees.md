# EPIC-02 - Fees Management
## School CRM - Epic 02

### Epic ID
EPIC-02

### Status
In Progress - 201, 202 Done | 203, 204, 205 Pending

### Owner
Team Lead - Anil Singh

### Target School
200-1500 students, Hindi + English Medium, Private School

---

## 1. Problem
School me Fee ka record Excel / Register me hota hai.
- Kaunsi Class ki kitni Fee hai, pata nahi chalta
- Kis Student ne kitni Fee di, kitni Due hai, pata nahi chalta
- Receipt haath se banti hai, duplicate / galat entry ho jaati hai
- Due wale Parents ko call karke batana padta hai
- Principal ko pata nahi chalta aaj kitni Collection hui

## 2. Goal
Ek hi jagah se Fee Structure, Collection, Due Reminder, Report, Ledger - sab manage ho.
- Fee Structure ek baar banao, sab Student par same lage
- Collection par Receipt auto bane, Due auto ghate
- Due wale ko WhatsApp Reminder jaye, duplicate na jaye
- Principal ko Daily / Monthly Collection dikhe
- Purani Receipt kabhi bhi Reprint ho, galat Entry Correction se thik ho, Delete na ho

## 3. Users
- Admin - Fee Structure banayega, Fee lega, Reminder bhejega
- Accountant - Fee lega, Receipt dega
- Principal - Report dekhega, Collection track karega
- Parent - Receipt lega, Reminder paayega (WhatsApp)

## 4. Stories In This Epic

| Story | Title | Status | Skill | Eval |
|---|---|---|---|---|
| STORY-201 | Fee Structure Setup | Done | skill-fees | golden-tests-STORY-201.md |
| STORY-202 | Fee Collection + Receipt | Done | skill-fees | golden-tests-STORY-202.md |
| STORY-203 | Due List + WhatsApp Reminder | Pending | skill-fees + skill-notification | golden-tests-STORY-203.md |
| STORY-204 | Collection Report + Dashboard | Pending | skill-fees | golden-tests-STORY-204.md |
| STORY-205 | Fee Ledger + Receipt Reprint + Correction | Pending | skill-fees | golden-tests-STORY-205.md |

### Story Order - Run One By One
```
201 Fee Structure -> 202 Fee Collect -> 203 Due Reminder -> 204 Report -> 205 Ledger / Reprint
```
- Ek time par ek Developer, ek Story, ek Task
- Har Story: Branch from develop -> Eval Pass -> Commit -> PR to develop -> Merge
- Agli Story tabhi shuru karo jab pichhli Merge ho gayi ho

## 5. Features - Summary

### 201 - Fee Structure
- Class-wise, Year-wise Fee Structure
- Fee Items: Tuition, Admission, Exam, Transport, Annual
- Total auto-calculate, Duplicate Class+Year blocked

### 202 - Fee Collection + Receipt
- Student search, Fee Detail - Total / Paid / Due
- Collect - Cash / UPI / Card, Receipt No auto Unique
- Over-collection blocked, Payment History

### 203 - Due List + Reminder
- Due List - Only Due > 0
- Single + Bulk Reminder - Max 50, WhatsApp Template
- Duplicate same day blocked, Due 0 blocked, DB Entry must be saved

### 204 - Collection Report
- Summary Cards, Date Filter, Daily List
- Class-wise Table, Mode-wise Table - Cash / UPI / Card
- No new model, calculated from FeePayment + FeeStructure

### 205 - Ledger + Reprint + Correction
- Full Ledger with Running Balance
- Receipt Reprint - Same Receipt No + Reprint mark
- Correction Entry - Reason required, Original never deleted, Delete NOT allowed

## 6. Data Models

### FeeStructure - From 201
- className, academicYear, feeItems [{name, amount, type}], totalAmount, isActive

### FeePayment - From 202
- studentId, feeStructureId, amountPaid, paymentMode, receiptNo, paymentDate, remark, collectedBy

### FeeReminder - From 203
- studentId, feeStructureId, dueAmount, message, channel=WhatsApp, status, sentAt, sentBy

### Correction - From 205
- Part of FeePayment with type=correction, linkedReceiptNo, reason
- No delete, only correction entry

### Rules
- Student / Admission models ko mat badlo
- FeeStructure ko 202, 203, 204, 205 me mat badlo
- FeePayment row ko kabhi Delete mat karo

## 7. APIs - Summary

### 201
- POST /api/fees/structure
- GET /api/fees/structure?class=&year=
- GET /api/fees/structure/:id
- PUT /api/fees/structure/:id

### 202
- GET /api/students/:id/fees
- POST /api/fees/collect
- GET /api/fees/receipt/:id
- GET /api/fees/payments?studentId=

### 203
- GET /api/fees/due?class=&minDue=
- POST /api/fees/reminder/:studentId
- POST /api/fees/reminder/bulk
- GET /api/fees/reminder/history?studentId=

### 204
- GET /api/fees/report/summary?from=&to=
- GET /api/fees/report/daily?date=
- GET /api/fees/report/class-wise
- GET /api/fees/report/mode-wise

### 205
- GET /api/students/:id/fees/ledger
- GET /api/fees/receipt/:id
- POST /api/fees/correction
- GET /api/fees/correction/history?studentId=

### Response Format - All APIs
- Success: { success: true, data: {...} }
- Error: { success: false, message: "..." }

## 8. UI - Common Rules
- Guideline: 11-design/ui-guidelines.md V2 Premium - 100% follow
- Stack: React + Tailwind, client/ only, public/ me nahi
- Layout: Sidebar 260px + Topbar 64px, NO Top Buttons
- Top: Stats Cards with Icons
- Components: Button 44px, Input 44px, Radius 16px Card / 8px Input, Label upar, Error neeche Red me
- Colors: Primary Blue #1E40AF, apne man se color mat banao
- Empty State: Icon + Title + Button
- Mobile: 1 Column, Desktop: 2 Column
- Failed to fetch nahi aana chahiye, Retry Button ke saath Error dikhao

## 9. Skills Used
- 05-skills/skill-fees/SKILL.md - For 201, 202, 204, 205
- 05-skills/skill-notification/SKILL.md - For 203

## 10. Stories + Evals - File Paths
- Stories: 02-product/stories/STORY-201-fee-structure.md, STORY-202-fee-collect.md, STORY-203-due-reminder.md, STORY-204-collection-report.md, STORY-205-fee-ledger.md
- Evals: 09-evals/epic02/golden-tests-STORY-201.md, 202.md, 203.md, 204.md, 205.md
- Tasks: TASK-201, TASK-202, TASK-203, TASK-204, TASK-205 prompts - one by one

## 11. Out of Scope - Epic 02 Me Nahi
- Real WhatsApp Business API - MVP me Mock / Log only, Real API alag Epic / Task me
- SMS / Email Reminder - Nahi
- Auto Reminder Scheduler - Manual only in MVP
- Online Payment Gateway - Nahi, Cash / UPI / Card manual entry only
- Discount / Scholarship / Concession - Future Epic, abhi nahi
- Export to Excel / PDF Report - Future, abhi nahi

## 12. Definition of Done - Epic 02 Complete Tabhi Hoga Jab
- [ ] 201, 202, 203, 204, 205 sab develop me Merge ho gaye
- [ ] Har Story ka Eval Pass hai
- [ ] Har Story ka PR develop ko hai, main ko nahi
- [ ] Koi Hardcoded data nahi hai, sab DB se hai
- [ ] Koi Failed to fetch nahi hai
- [ ] UI 11-design V2 ke hisab se Premium hai, basic nahi
- [ ] Fee Delete kabhi nahi hota, sirf Correction hota hai
- [ ] Receipt No kabhi duplicate nahi hota

## 13. Next Epic After This
- Epic 03 - Attendance
- Epic 04 - Teacher / Staff
- Decision pending - Team Lead will decide after Epic 02 complete
