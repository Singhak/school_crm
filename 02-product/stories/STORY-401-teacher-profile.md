# STORY-401 - Teacher Registration + Profile
## Epic 04 - Teacher

### As a
School Admin

### I Want
To add Teacher with profile, so that school knows who teaches what.

### So That
- Teacher list is ready
- Assign, Attendance, Leave can use same Teacher

## Acceptance Criteria
1. Add Teacher Form: Naam (Required), Mobile (10 digit, Required, Unique), Subjects (Multi-select), Qualification, Joining Date, Salary (Optional)
2. Mobile duplicate -> Error: "Is Mobile par Teacher pehle se hai"
3. Mobile 10 digit nahi -> Error: "Mobile 10 digit ka hona chahiye"
4. Teacher List: Search by Naam / Mobile, Filter by Subject, Status Active / Inactive
5. Profile View: Naam, Mobile, Subjects, Qualification, Joining Date, Status
6. Edit Profile: Naam, Subjects, Qualification change kar sakte hain, Mobile change nahi kar sakte (Unique ke liye)
7. Inactive: Teacher ko Inactive kar sakte hain, Delete nahi kar sakte
8. Empty State: Icon + "Koi Teacher nahi hai" + Add Teacher Button

## Out of Scope
- Assign + Timetable - STORY-402
- Teacher Attendance - STORY-403
- Leave - STORY-404
- Correction - STORY-405

## Data Model
- New: Teacher - name, mobile, subjects, qualification, joiningDate, status, salary
- Do NOT modify Student / Fee / Attendance models
- Migration: server/migrations/011-create-teacher.js

## UI
- File: client/src/pages/TeacherList.jsx, client/src/pages/TeacherProfile.jsx
- Component: client/src/components/TeacherCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/teachers
- GET /api/teachers?search=&subject=
- GET /api/teachers/:id
- PUT /api/teachers/:id
