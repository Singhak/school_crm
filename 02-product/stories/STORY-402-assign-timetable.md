# STORY-402 - Class-Subject Assign + Timetable
## Epic 04 - Teacher

### As a
School Admin

### I Want
To assign Teacher to Class-Subject and see weekly Timetable, so that no clash happens.

### So That
- Har Class ko har Subject ka Teacher pata ho
- Ek Teacher ek Time par ek hi Class me ho
- Timetable ek jagah dikhe

## Acceptance Criteria
1. Assign Form: Teacher Select, Class Select, Subject Select, Day (Mon-Sat), Period (1-8), Start Time, End Time
2. Overlapping blocked: Same Teacher, Same Day, Same Period pehle se assign hai -> Error: "Is Time par Teacher pehle se assign hai"
3. Same Class + Same Subject + Same Day + Same Period pehle se kisi aur Teacher ko assign hai -> Error: "Is Class ke is Period me Teacher pehle se hai"
4. Timetable View: Filter by Class, Filter by Day, Table: Period, Subject, Teacher
5. Assign List: Teacher-wise, Class-wise dekh sakte hain
6. Assign Delete allowed: Assign ko delete kar sakte hain, Teacher ko delete nahi kar sakte
7. Inactive Teacher ko Assign nahi kar sakte -> Error: "Inactive Teacher ko Assign nahi kar sakte"

## Out of Scope
- Teacher Profile - STORY-401
- Teacher Attendance - STORY-403
- Leave - STORY-404

## Data Model
- New: TeacherAssign - teacherId, className, subject, day, period, startTime, endTime
- Uses Teacher from 401, do NOT modify Teacher / Student models
- Migration: server/migrations/012-create-teacher-assign.js

## UI
- File: client/src/pages/TeacherAssign.jsx, client/src/pages/Timetable.jsx
- Component: client/src/components/TimetableCard.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- POST /api/teachers/assign
- GET /api/teachers/assign?teacherId=&class=
- GET /api/teachers/timetable?class=&day=
- DELETE /api/teachers/assign/:id
