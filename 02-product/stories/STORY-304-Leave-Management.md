# STORY-304 - Leave Application + Approval
## Epic 03 - Attendance

### As a
Parent / Admin

### I Want
To apply leave for a student and get it approved, so that leave days are not marked Absent.

### So That
- Leave record is saved
- Approved Leave shows as Leave, not Absent
- Overlapping leave does not happen

## Acceptance Criteria
1. Apply Leave Form: Student Select, From Date, To Date, Reason (Required), Apply Button
2. Reason empty -> Error: "Reason required for leave"
3. From > To -> Error: "From Date To Date se bada nahi ho sakta"
4. Overlapping Leave blocked: Same student same dates pehle se Leave hai -> Error: "Is date par Leave pehle se hai"
5. Leave List: Student, From, To, Reason, Status - Pending / Approved / Rejected
6. Approve -> Status Approved, Attendance for those dates becomes Leave (if Attendance already marked Absent, it changes to Leave via correction logic, not delete)
7. Reject -> Status Rejected, Reason for reject required
8. Pending Leave cannot be deleted, only Approve / Reject

## Out of Scope
- Teacher Leave - Alag Epic
- Auto approval - Manual only

## Data Model
- New: Leave - studentId, fromDate, toDate, reason, status, appliedBy, approvedBy
- Uses Attendance from 301, do NOT delete Attendance rows
- Migration: server/migrations/009-create-leave.js

## UI
- File: client/src/pages/LeaveList.jsx
- Component: client/src/components/LeaveCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/attendance/leave
- GET /api/attendance/leave?studentId=&status=
- PUT /api/attendance/leave/:id/approve
- PUT /api/attendance/leave/:id/reject
