# STORY-503 - Result Calculation + Report Card
## Epic 05 - Exam

### As a
Principal / Parent

### I Want
To see Result with Total, %, Grade, Rank and Print Report Card, so Parent ko Result samajh aaye.

### So That
- Marks jodne me galti na ho
- Grade fixed rule se bane
- Report Card ek click me Print ho

## Acceptance Criteria
1. Result Page: Select Exam + Class, Student List with Total, %, Grade, Pass / Fail
2. Calculation: Total = Sum of all Subjects Obtained, % = TotalObtained / TotalMarks * 100, Grade: >=90 A+, >=80 A, >=70 B+, >=60 B, >=50 C, >=40 D, <40 Fail, Pass = Har Subject me >=40%
3. Rank: Class me % ke hisab se Rank 1, 2, 3 - Same % par same Rank
4. Report Card: Click Student -> Report Card dikhe: Student Naam, Class, Exam, Subject Table - Subject, Total Marks, Obtained, Grade per Subject, Total, %, Overall Grade, Result, Principal Signature area, Print Button
5. Fail Student ki Row Red me highlight ho
6. No manual Total / Grade entry - sab auto calculate ho
7. Empty State: Agar Marks nahi dale hain toh Icon + "Marks abhi nahi dale gaye"

## Out of Scope
- Marks Entry - STORY-502
- Publish - STORY-504
- Correction - STORY-505

## Data Model
- No new manual model - Result calculated from Marks + Exam
- Optional Result cache: examId, studentId, totalObtained, totalMarks, percentage, grade, result, rank
- Do NOT modify Exam / Marks / Student models

## UI
- File: client/src/pages/ResultList.jsx, client/src/pages/ReportCard.jsx
- Component: client/src/components/ReportCardView.jsx
- Guideline: 11-design/ui-guidelines.md V2 Premium

## API
- GET /api/exams/:id/result?studentId=
- GET /api/exams/:id/report-card/:studentId
- GET /api/exams/:id/result/class-wise
