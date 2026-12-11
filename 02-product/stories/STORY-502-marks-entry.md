# STORY-502 - Marks Entry
## Epic 05 - Exam

### As a
Teacher

### I Want
To enter Marks student-wise subject-wise, so Result auto bane.

### So That
- Marks ek jagah save hon
- Galat Marks entry na ho
- Result ke liye dobara Marks na dalne paden

## Acceptance Criteria
1. Select Exam + Class, Student List shows all students of that Class
2. Each Student Row: Naam, Har Subject ke liye Marks Input - Placeholder Total Marks dikhe
3. Marks Validation: Marks <0 ya > Total Marks -> Error: "Marks 0 se Total Marks ke beech me hone chahiye", Save nahi hoga
4. Save Button -> Sab Marks saved in one go, Success Green: "Marks save ho gaye"
5. Duplicate blocked: Same Exam + Same Student + Same Subject dobara Marks dalne par Error: "Marks pehle se dale gaye hain"
6. Published Exam me Marks Entry blocked -> Error: "Published Exam me Marks nahi dal sakte"
7. Absent Student ke liye Marks = -1 ya Absent checkbox - Absent ko Fail mat gino, alag se dikhao (MVP me Absent ko 0 mat mano, Absent mark karo)

## Out of Scope
- Exam Setup - STORY-501
- Result Calculation - STORY-503 (Auto hoga, par is story me sirf Entry)
- Publish - STORY-504

## Data Model
- New: Marks - examId, studentId, subject, marksObtained, totalMarks, enteredBy, enteredAt
- Uses Exam from 501, do NOT modify Exam / Student models
- Migration: server/migrations/017-create-marks.js

## UI
- File: client/src/pages/MarksEntry.jsx
- Component: client/src/components/MarksRow.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- GET /api/exams/:id/marks?studentId=
- POST /api/exams/:id/marks
