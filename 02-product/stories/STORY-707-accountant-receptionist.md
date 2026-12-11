# STORY-707 - Accountant + Receptionist Roles
## Epic 07 Add-on - 701-705 DONE Hai, Ye Uske Baad Ka Kaam Hai

### As a
Accountant / Receptionist

### I Want
To have separate Accountant and Receptionist Roles, so Fees ka kaam Principal ko na karna pade, Enquiry ka kaam Admin ko na karna pade.

### So That
- Fees sirf Accountant karega
- Enquiry / Admission sirf Receptionist karega

## Acceptance Criteria
1. Accountant Dashboard: /accountant-dashboard - Collected Today, Pending Today, Due This Month, Receipts Today, Due List Table, Collect Fees Button, Print Receipt Button, Send Reminder Button
2. Receptionist Dashboard: /receptionist-dashboard - New Enquiries Today, Follow-up Pending, Admissions Today, Calls Pending, Enquiry List, Add Enquiry Button, Follow-up Call Button
3. Accountant ne Fees Collect kiya -> Success, Receipt bane, DB Entry bane
4. Accountant ne Marks Entry ki koshish ki -> 403 + Toast "You do not have access to this page."
5. Receptionist ne Enquiry Add kiya -> Success, DB Entry bane
6. Receptionist ne Fees Collect ki koshish ki -> 403
7. Receptionist ne Teacher Assign ki koshish ki -> 403
8. Accountant ne Notice Create ki koshish ki -> 403 (Fees Reminder alag hai, wo 705 me hai, Notice nahi)
9. Empty State: No Due -> Icon + "No due fees" + Button, No Enquiry -> Icon + "No enquiries yet" + Add Enquiry Button

## Out of Scope
- Owner + Principal Split - STORY-706 (already done)
- Multi-Role - STORY-708

## Data Model
- Uses User from 701-705, Add role values Accountant / Receptionist, No new model
- Uses Fee + Enquiry models from Epic 01 / 02, Do NOT modify them

## UI
- File: client/src/pages/AccountantDashboard.jsx, client/src/pages/ReceptionistDashboard.jsx
- Guideline: 11-design/ui-guidelines.md V3 Premium, Standard English Only

## API
- GET /api/accountant/summary
- GET /api/receptionist/summary
- POST /api/fees/collect - Accountant only, Teacher / Receptionist -> 403
- POST /api/enquiries - Receptionist only
