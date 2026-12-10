# STORY-203 - Due List + WhatsApp Reminder
## Epic 02 - Fees

### As a
School Admin

### I Want
To see which students have not paid fees, and send them a WhatsApp reminder, so that collection increases without calling everyone.

### So That
- Admin does not need to call each parent
- Due collection is tracked
- No parent gets duplicate reminder in same day

---

## Acceptance Criteria

1. **Due List**
   - Page shows only students where Due > 0
   - Due 0 students must NOT show in Due List
   - Each row shows: Student Naam, Class, Mobile, Total Fee, Paid, Due, Last Reminder Date
   - Search by Naam / Admission No works
   - Filter by Class works

2. **Single Reminder**
   - Click Reminder Button -> Reminder is sent (MVP: Log + DB Save, no real WhatsApp API)
   - DB entry created in FeeReminder model
   - Button becomes Disabled + shows "Reminder bhej diya"
   - Success message Green: "Reminder bhej diya"

3. **Duplicate Protection**
   - Same student cannot get 2 reminders in same day
   - Second attempt shows Error: "Aaj Reminder pehle hi bheja gaya hai"

4. **Due 0 Protection**
   - Due 0 student ko Reminder button should not be clickable / should show Error: "Due 0 hai, Reminder nahi bheja"

5. **Bulk Reminder**
   - Bulk Reminder Button sends to all Due students
   - Max 50 at a time
   - Each gets DB entry

6. **History**
   - History shows when reminder was sent for a student

## Out of Scope
- Real WhatsApp Business API integration - will be separate task later
- SMS / Email reminder - not in MVP
- Auto reminder scheduler - not in MVP, manual only

## Data Model
- Uses: FeeStructure, FeePayment (already exist from 201, 202)
- New: FeeReminder - studentId, feeStructureId, dueAmount, message, channel=WhatsApp, status, sentAt, sentBy
- Do NOT modify Student / FeeStructure / FeePayment models

## UI
- File: client/src/pages/FeeDueList.jsx
- Component: client/src/components/DueCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium - Sidebar + Stats Cards + Icons
- Message Template:
  Namaste, {Parent Naam} ji, {Student Naam} (Class {Class}) ki Fee Rs {DueAmount} due hai. Kripya jald se jald Fee jama karwayein. - {School Naam}

## API
- GET /api/fees/due?class=&minDue=
- POST /api/fees/reminder/:studentId
- POST /api/fees/reminder/bulk
- GET /api/fees/reminder/history?studentId=
