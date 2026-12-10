# STORY-404 - Teacher Leave + Approval
## Epic 04 - Teacher

### As a
Teacher / Admin

### I Want
To apply Teacher Leave and get it approved, so Leave days are not marked Absent.

### So That
- Leave record is saved
- Approved Leave Attendance me Leave dikhe
- Overlapping Leave na ho

## Acceptance Criteria
1. Apply Leave Form: Teacher Select, From Date, To Date, Reason (Required), Apply Button
2. Reason empty -> Error: "Reason required for leave"
3. From > To -> Error: "From Date To Date se bada nahi ho sakta"
4. Overlapping Leave blocked: Same Teacher same dates pehle se Leave hai -> Error: "Is date par Leave pehle se hai"
5. Leave List: Teacher, From, To, Reason, Status - Pending / Approved / Rejected
6. Approve -> Status Approved, Attendance for those dates becomes Leave
7. Reject -> Status Rejected, Reject Reason required
8. Pending Leave cannot be deleted, only Approve / Reject

## Out of Scope
- Teacher Profile - STORY-401
- Teacher Attendance Mark - STORY-403
- Payroll - Nahi

## Data Model
- New: TeacherLeave - teacherId, fromDate, toDate, reason, status, appliedBy, approvedBy
- Uses Teacher + TeacherAttendance, do NOT delete Attendance rows
- Migration: server/migrations/014-create-teacher-leave.js

## UI
- File: client/src/pages/TeacherLeave.jsx
- Component: client/src/components/TeacherLeaveCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/teachers/leave
- GET /api/teachers/leave?teacherId=&status=
- PUT /api/teachers/leave/:id/approve
- PUT /api/teachers/leave/:id/reject
